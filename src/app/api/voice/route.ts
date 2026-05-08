import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { transcribeAudio, parseVoiceTranscript } from '@/lib/ai'
import { format } from 'date-fns'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { audioBase64, transcript: providedTranscript } = await req.json()

    let transcript = providedTranscript
    if (!transcript && audioBase64) {
      transcript = await transcribeAudio(audioBase64)
    }

    if (!transcript) {
      return NextResponse.json({ error: 'No transcript available' }, { status: 400 })
    }

    const currentDate = format(new Date(), 'yyyy-MM-dd')
    const parsed = await parseVoiceTranscript(transcript, currentDate)

    const voiceEntry = await prisma.voiceEntry.create({
      data: {
        userId: session.user.id,
        rawTranscript: transcript,
        parsedAmount: parsed.amount || null,
        parsedCurrency: parsed.currency || null,
        parsedType: parsed.type || null,
        parsedDate: parsed.date ? new Date(parsed.date) : null,
        parsedCategory: parsed.category || null,
        parsedTag: parsed.tag || null,
        parsedClient: parsed.client || null,
        aiConfidenceScore:
          parsed.confidence
            ? (parsed.confidence.amount +
                parsed.confidence.type +
                parsed.confidence.date +
                parsed.confidence.category +
                parsed.confidence.tag) /
              5
            : null,
      },
    })

    return NextResponse.json({
      voiceEntryId: voiceEntry.id,
      transcript,
      parsed,
    })
  } catch (error) {
    console.error('Voice route error:', error)
    return NextResponse.json({ error: 'Failed to process voice entry' }, { status: 500 })
  }
}

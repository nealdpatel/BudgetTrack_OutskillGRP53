import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { processReceiptImage } from '@/lib/ai'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { imageBase64, mimeType, fileName } = await req.json()

    if (!imageBase64) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 })
    }

    const extracted = await processReceiptImage(imageBase64, mimeType || 'image/jpeg')

    const receipt = await prisma.receipt.create({
      data: {
        userId: session.user.id,
        fileUrl: `data:${mimeType};base64,${imageBase64.slice(0, 50)}...`,
        fileType: mimeType || 'image/jpeg',
        extractedMerchant: extracted.merchant || null,
        extractedAmount: extracted.amount || null,
        extractedCurrency: extracted.currency || null,
        extractedDate: extracted.date ? new Date(extracted.date) : null,
        extractedCategory: extracted.category || null,
        extractedTag: extracted.tag || null,
        extractedTaxDeductible: extracted.isTaxDeductible ?? null,
        aiConfidenceScore: extracted.confidence
          ? (extracted.confidence.merchant +
              extracted.confidence.amount +
              extracted.confidence.date +
              extracted.confidence.category) /
            4
          : null,
        processingStatus: 'completed',
      },
    })

    return NextResponse.json({
      receiptId: receipt.id,
      extracted,
    })
  } catch (error) {
    console.error('Receipt route error:', error)
    return NextResponse.json({ error: 'Failed to process receipt' }, { status: 500 })
  }
}

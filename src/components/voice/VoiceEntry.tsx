'use client'

import { useState, useRef, useCallback } from 'react'
import { Mic, Square, Loader } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

interface VoiceEntryProps {
  onParsed: (data: {
    voiceEntryId: string
    transcript: string
    parsed: {
      amount: number | null
      type: string | null
      date: string | null
      category: string | null
      tag: string
      note: string | null
      confidence: Record<string, number>
    }
  }) => void
}

type RecordingState = 'idle' | 'recording' | 'processing' | 'done' | 'error'

export function VoiceEntry({ onParsed }: VoiceEntryProps) {
  const [state, setState] = useState<RecordingState>('idle')
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState('')
  const [manualText, setManualText] = useState('')
  const [showManual, setShowManual] = useState(false)
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognition = useRef<any>(null)

  const startRecording = useCallback(async () => {
    setError('')
    chunks.current = []
    setState('recording')

    // Try browser SpeechRecognition first for live transcript
    type SpeechRecognitionCtor = new () => {
      continuous: boolean
      interimResults: boolean
      onresult: ((event: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => void) | null
      start: () => void
      stop: () => void
    }
    const SpeechRecognitionAPI: SpeechRecognitionCtor | undefined =
      typeof window !== 'undefined'
        ? (
          (window as unknown as { SpeechRecognition?: SpeechRecognitionCtor }).SpeechRecognition ||
          (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionCtor }).webkitSpeechRecognition
          )
        : undefined

    if (SpeechRecognitionAPI) {
      const rec = new SpeechRecognitionAPI()
      rec.continuous = true
      rec.interimResults = true
      rec.onresult = (event) => {
        let text = ''
        for (let i = 0; i < Object.keys(event.results).length; i++) {
          text += event.results[i][0].transcript
        }
        setTranscript(text)
      }
      rec.start()
      recognition.current = rec
    }

    // Also record audio for Whisper
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      mediaRecorder.current = recorder
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.current.push(e.data)
      }
      recorder.start(100)
    } catch {
      // No mic — use speech recognition only
    }
  }, [])

  const stopRecording = useCallback(async () => {
    setState('processing')

    if (recognition.current) {
      recognition.current.stop()
    }

    const finalTranscript = transcript

    if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
      await new Promise<void>((resolve) => {
        mediaRecorder.current!.onstop = () => resolve()
        mediaRecorder.current!.stop()
        mediaRecorder.current!.stream.getTracks().forEach((t) => t.stop())
      })
    }

    // Convert audio to base64 if we have chunks
    let audioBase64: string | undefined
    if (chunks.current.length > 0) {
      const blob = new Blob(chunks.current, { type: 'audio/webm' })
      const buffer = await blob.arrayBuffer()
      const bytes = new Uint8Array(buffer)
      let binary = ''
      bytes.forEach((b) => (binary += String.fromCharCode(b)))
      audioBase64 = btoa(binary)
    }

    try {
      const res = await fetch('/api/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          transcript: finalTranscript || undefined,
        }),
      })

      if (!res.ok) throw new Error('Failed to process')

      const data = await res.json()
      setTranscript(data.transcript)
      setState('done')
      onParsed(data)
    } catch {
      setState('error')
      setError('Failed to process audio. Try typing instead.')
    }
  }, [transcript, onParsed])

  const handleManualSubmit = async () => {
    if (!manualText.trim()) return
    setState('processing')
    setTranscript(manualText)

    try {
      const res = await fetch('/api/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: manualText }),
      })

      if (!res.ok) throw new Error('Failed to process')

      const data = await res.json()
      setState('done')
      onParsed(data)
    } catch {
      setState('error')
      setError('Failed to process. Please try again.')
    }
  }

  return (
    <div className="flex flex-col items-center gap-6 py-8 px-4">
      {/* Microphone button */}
      <div className="relative">
        {state === 'recording' && (
          <>
            <div className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-30 scale-125" />
            <div className="absolute inset-0 rounded-full bg-red-300 animate-ping opacity-20 scale-150" style={{ animationDelay: '150ms' }} />
          </>
        )}
        <button
          onClick={state === 'recording' ? stopRecording : state === 'idle' ? startRecording : undefined}
          disabled={state === 'processing'}
          className={cn(
            'relative w-24 h-24 rounded-full flex items-center justify-center shadow-xl transition-all duration-200',
            state === 'idle' && 'bg-[#0F3460] hover:bg-[#0a2444] active:scale-95',
            state === 'recording' && 'bg-red-500 hover:bg-red-600',
            state === 'processing' && 'bg-gray-300',
            state === 'done' && 'bg-emerald-500',
            state === 'error' && 'bg-red-500'
          )}
        >
          {state === 'processing' ? (
            <Loader size={32} className="text-white animate-spin" />
          ) : state === 'recording' ? (
            <Square size={28} className="text-white fill-white" />
          ) : (
            <Mic size={32} className="text-white" />
          )}
        </button>
      </div>

      {/* Status text */}
      <div className="text-center">
        {state === 'idle' && (
          <p className="text-gray-600 font-medium">Tap to speak</p>
        )}
        {state === 'recording' && (
          <p className="text-red-500 font-medium animate-pulse">Recording... Tap to stop</p>
        )}
        {state === 'processing' && (
          <p className="text-gray-500 font-medium">Processing your voice...</p>
        )}
        {state === 'done' && (
          <p className="text-emerald-600 font-medium">Got it!</p>
        )}
      </div>

      {/* Live transcript */}
      {transcript && (
        <div className="w-full bg-gray-50 rounded-2xl p-4 border border-gray-200">
          <p className="text-xs font-semibold text-gray-500 mb-1">Transcript</p>
          <p className="text-sm text-gray-700 italic">"{transcript}"</p>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-500 text-center">{error}</p>
      )}

      {/* Example prompts */}
      {state === 'idle' && (
        <div className="w-full space-y-2">
          <p className="text-xs font-semibold text-gray-400 text-center uppercase tracking-wide">Try saying...</p>
          {[
            'Paid 2500 from TechCorp for the redesign project today',
            'Spent 45 dollars on lunch with a client',
            'Adobe subscription 49 dollars business expense',
          ].map((example, i) => (
            <button
              key={i}
              onClick={() => {
                setManualText(example)
                setShowManual(true)
              }}
              className="w-full text-left text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2 hover:bg-gray-100 transition-colors border border-gray-100"
            >
              "{example}"
            </button>
          ))}
        </div>
      )}

      {/* Manual text input fallback */}
      <div className="w-full">
        <button
          onClick={() => setShowManual(!showManual)}
          className="text-sm text-gray-400 underline w-full text-center"
        >
          {showManual ? 'Hide' : 'Type instead'}
        </button>
        {showManual && (
          <div className="mt-3 space-y-2">
            <textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Type what you'd say, e.g. 'Spent $50 on software today for work'"
              className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-[#0F3460] resize-none"
              rows={3}
            />
            <Button
              onClick={handleManualSubmit}
              fullWidth
              disabled={!manualText.trim() || state === 'processing'}
              loading={state === 'processing'}
            >
              Parse Text
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

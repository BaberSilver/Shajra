import { useCallback, useRef, useState } from 'react'

/** Minimal typing for the (still vendor-prefixed) Web Speech API. */
interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getRecognition(): SpeechRecognitionCtor | undefined {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/** Voice input; `supported` is false in browsers without the Web Speech API. */
export function useVoiceInput(lang: string, onText: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const Ctor = getRecognition()

  const start = useCallback(() => {
    if (!Ctor) return
    const recognition = new Ctor()
    recognition.lang = lang === 'ur' ? 'ur-PK' : 'en-US'
    recognition.interimResults = false
    recognition.onresult = (e) => onText(e.results[0][0].transcript)
    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)
    recognitionRef.current = recognition
    setListening(true)
    recognition.start()
  }, [Ctor, lang, onText])

  const stop = useCallback(() => recognitionRef.current?.stop(), [])

  return { supported: Boolean(Ctor), listening, start, stop }
}

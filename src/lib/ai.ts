import OpenAI from 'openai'

const openai = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your-openai-api-key-here'
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

const CATEGORIES = [
  'Client Payment', 'Project Milestone', 'Retainer', 'Platform Payout', 'Royalty',
  'Refund Received', 'Other Income', 'Software & Tools', 'Hardware & Equipment',
  'Meals & Entertainment', 'Travel & Transport', 'Marketing & Advertising',
  'Professional Development', 'Office & Workspace', 'Subscriptions', 'Packaging & Materials',
  'Contractor Fees', 'Accounting & Legal', 'Platform Fees', 'Groceries', 'Rent & Housing',
  'Personal Transport', 'Entertainment', 'Healthcare', 'Utilities', 'Other Business', 'Other Personal',
]

export interface VoiceParseResult {
  amount: number | null
  currency: string | null
  type: 'income' | 'expense' | null
  date: string | null
  category: string | null
  tag: 'personal' | 'business' | 'needs_review'
  client: string | null
  note: string | null
  confidence: {
    amount: number
    type: number
    date: number
    category: number
    tag: number
  }
}

export interface ReceiptParseResult {
  merchant: string | null
  amount: number | null
  currency: string | null
  date: string | null
  category: string | null
  tag: 'personal' | 'business' | 'needs_review'
  isTaxDeductible: boolean | null
  confidence: {
    merchant: number
    amount: number
    date: number
    category: number
  }
}

export async function parseVoiceTranscript(
  transcript: string,
  currentDate: string
): Promise<VoiceParseResult> {
  if (!openai) {
    return mockVoiceParse(transcript, currentDate)
  }

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are a financial transaction parser for a freelancer finance app.
Extract transaction details from spoken input.
Return ONLY valid JSON with this shape:
{
  "amount": number | null,
  "currency": "USD" | "EUR" | "GBP" | null,
  "type": "income" | "expense" | null,
  "date": "YYYY-MM-DD" | null,
  "category": string | null,
  "tag": "personal" | "business" | "needs_review",
  "client": string | null,
  "note": string | null,
  "confidence": {
    "amount": 0-1,
    "type": 0-1,
    "date": 0-1,
    "category": 0-1,
    "tag": 0-1
  }
}
Available categories: ${CATEGORIES.join(', ')}
Today's date: ${currentDate}
Resolve relative dates like "today", "yesterday" to actual dates.`,
        },
        {
          role: 'user',
          content: transcript,
        },
      ],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    })

    const content = response.choices[0].message.content
    if (!content) return mockVoiceParse(transcript, currentDate)
    return JSON.parse(content) as VoiceParseResult
  } catch {
    return mockVoiceParse(transcript, currentDate)
  }
}

export async function transcribeAudio(audioBase64: string): Promise<string> {
  if (!openai) {
    return 'Mock transcript: spent 50 dollars on software tools for my business today'
  }

  try {
    const buffer = Buffer.from(audioBase64, 'base64')
    const blob = new Blob([buffer], { type: 'audio/webm' })
    const file = new File([blob], 'audio.webm', { type: 'audio/webm' })

    const response = await openai.audio.transcriptions.create({
      file,
      model: 'whisper-1',
    })

    return response.text
  } catch {
    return 'Mock transcript: spent 50 dollars on software tools for my business today'
  }
}

export async function processReceiptImage(
  base64Image: string,
  mimeType: string
): Promise<ReceiptParseResult> {
  if (!openai) {
    return mockReceiptParse()
  }

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Analyze this receipt/invoice image and extract transaction details.
Return ONLY valid JSON:
{
  "merchant": string | null,
  "amount": number | null,
  "currency": string | null,
  "date": "YYYY-MM-DD" | null,
  "category": string | null,
  "tag": "personal" | "business" | "needs_review",
  "isTaxDeductible": boolean | null,
  "confidence": { "merchant": 0-1, "amount": 0-1, "date": 0-1, "category": 0-1 }
}
Available categories: ${CATEGORIES.join(', ')}`,
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    })

    const content = response.choices[0].message.content
    if (!content) return mockReceiptParse()
    return JSON.parse(content) as ReceiptParseResult
  } catch {
    return mockReceiptParse()
  }
}

export async function classifyPersonalBusiness(
  category: string,
  note: string,
  merchant: string
): Promise<{ tag: string; confidence: number }> {
  if (!openai) {
    return { tag: 'needs_review', confidence: 0.5 }
  }

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'Classify this transaction as personal, business, or needs_review. Return JSON: {"tag": "personal"|"business"|"needs_review", "confidence": 0-1}',
        },
        {
          role: 'user',
          content: `Category: ${category}, Note: ${note}, Merchant: ${merchant}`,
        },
      ],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    })

    const content = response.choices[0].message.content
    if (!content) return { tag: 'needs_review', confidence: 0.5 }
    return JSON.parse(content)
  } catch {
    return { tag: 'needs_review', confidence: 0.5 }
  }
}

export async function suggestCategory(
  note: string,
  merchant: string,
  type: string
): Promise<{ category: string; confidence: number }> {
  if (!openai) {
    return { category: type === 'income' ? 'Client Payment' : 'Other Business', confidence: 0.5 }
  }

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `Suggest the best category for this transaction from: ${CATEGORIES.join(', ')}. Return JSON: {"category": string, "confidence": 0-1}`,
        },
        {
          role: 'user',
          content: `Note: ${note}, Merchant: ${merchant}, Type: ${type}`,
        },
      ],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    })

    const content = response.choices[0].message.content
    if (!content) return { category: 'Other Business', confidence: 0.5 }
    return JSON.parse(content)
  } catch {
    return { category: 'Other Business', confidence: 0.5 }
  }
}

function mockVoiceParse(transcript: string, currentDate: string): VoiceParseResult {
  const lower = transcript.toLowerCase()
  const amountMatch = lower.match(/\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|bucks?)?/)
  const amount = amountMatch ? parseFloat(amountMatch[1]) : 50

  const isIncome = lower.includes('received') || lower.includes('payment') || lower.includes('paid me') || lower.includes('invoice')
  const type = isIncome ? 'income' : 'expense'

  const isBusiness = lower.includes('business') || lower.includes('client') || lower.includes('work') || lower.includes('invoice')
  const tag = isBusiness ? 'business' : 'personal'

  let category = isIncome ? 'Client Payment' : 'Other Business'
  if (lower.includes('software') || lower.includes('subscription') || lower.includes('app')) category = 'Software & Tools'
  if (lower.includes('coffee') || lower.includes('lunch') || lower.includes('dinner') || lower.includes('food')) category = 'Meals & Entertainment'
  if (lower.includes('travel') || lower.includes('flight') || lower.includes('uber') || lower.includes('transport')) category = 'Travel & Transport'
  if (lower.includes('grocery') || lower.includes('groceries')) category = 'Groceries'

  return {
    amount,
    currency: 'USD',
    type,
    date: currentDate,
    category,
    tag,
    client: null,
    note: transcript.slice(0, 100),
    confidence: {
      amount: amountMatch ? 0.9 : 0.3,
      type: 0.7,
      date: 0.8,
      category: 0.6,
      tag: 0.7,
    },
  }
}

function mockReceiptParse(): ReceiptParseResult {
  return {
    merchant: 'Adobe Inc',
    amount: 54.99,
    currency: 'USD',
    date: new Date().toISOString().slice(0, 10),
    category: 'Software & Tools',
    tag: 'business',
    isTaxDeductible: true,
    confidence: {
      merchant: 0.95,
      amount: 0.98,
      date: 0.9,
      category: 0.85,
    },
  }
}

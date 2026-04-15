/**
 * OpenAI-compatible API translation layer.
 *
 * When ANTHROPIC_BASE_URL points to a non-Anthropic endpoint (e.g. an
 * OpenAI-compatible proxy), this module provides a custom `fetch` that
 * transparently translates Anthropic SDK requests into OpenAI chat/completions
 * format and converts the responses back.
 *
 * Supports:
 *  - Text messages (streaming & non-streaming)
 *  - System prompts
 *  - Tool definitions, tool_use, tool_result
 *  - Auth header rewriting (x-api-key → Authorization: Bearer)
 */

// ---------------------------------------------------------------------------
// Types (minimal, only what we need)
// ---------------------------------------------------------------------------

interface AnthropicContentBlock {
  type: string
  text?: string
  id?: string
  name?: string
  input?: unknown
  tool_use_id?: string
  content?: string | AnthropicContentBlock[]
  // thinking
  thinking?: string
  signature?: string
}

interface AnthropicMessage {
  role: string
  content: string | AnthropicContentBlock[]
}

interface AnthropicTool {
  name: string
  description?: string
  input_schema?: unknown
  type?: string
  // cache_control etc.
  [k: string]: unknown
}

interface AnthropicRequestBody {
  model: string
  messages: AnthropicMessage[]
  max_tokens?: number
  system?: string | AnthropicContentBlock[]
  stream?: boolean
  tools?: AnthropicTool[]
  temperature?: number
  top_p?: number
  top_k?: number
  stop_sequences?: string[]
  metadata?: unknown
  // extra / beta params
  [k: string]: unknown
}

interface OpenAIChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string | null
  tool_calls?: OpenAIToolCall[]
  tool_call_id?: string
}

interface OpenAIToolCall {
  id: string
  type: 'function'
  function: { name: string; arguments: string }
}

interface OpenAITool {
  type: 'function'
  function: { name: string; description?: string; parameters?: unknown }
}

// ---------------------------------------------------------------------------
// Helpers – detect whether translation is needed
// ---------------------------------------------------------------------------

export function shouldUseOpenAICompat(): boolean {
  const baseUrl = process.env.ANTHROPIC_BASE_URL
  if (!baseUrl) return false
  try {
    const host = new URL(baseUrl).host
    const anthropicHosts = ['api.anthropic.com', 'api-staging.anthropic.com']
    return !anthropicHosts.includes(host)
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// Request translation: Anthropic → OpenAI
// ---------------------------------------------------------------------------

function anthropicContentToString(
  content: string | AnthropicContentBlock[],
): string {
  if (typeof content === 'string') return content
  return content
    .filter((b) => b.type === 'text')
    .map((b) => b.text ?? '')
    .join('')
}

function convertMessages(
  anthropicMessages: AnthropicMessage[],
  system?: string | AnthropicContentBlock[],
): OpenAIChatMessage[] {
  const out: OpenAIChatMessage[] = []

  // System prompt first
  if (system) {
    const sysText =
      typeof system === 'string'
        ? system
        : system
            .filter((b) => b.type === 'text')
            .map((b) => b.text ?? '')
            .join('\n')
    if (sysText) {
      out.push({ role: 'system', content: sysText })
    }
  }

  for (const msg of anthropicMessages) {
    if (msg.role === 'assistant') {
      // Assistant messages may contain text + tool_use + thinking blocks
      // Skip thinking blocks - only keep text and tool_use
      if (typeof msg.content === 'string') {
        out.push({ role: 'assistant', content: msg.content })
      } else if (Array.isArray(msg.content)) {
        const textParts = msg.content
          .filter((b) => b.type === 'text')
          .map((b) => b.text ?? '')
          .join('')
        const toolUseBlocks = msg.content.filter((b) => b.type === 'tool_use')

        const assistantMsg: OpenAIChatMessage = {
          role: 'assistant',
          content: textParts || null,
        }
        if (toolUseBlocks.length > 0) {
          assistantMsg.tool_calls = toolUseBlocks.map((b) => ({
            id: b.id ?? `call_${Math.random().toString(36).slice(2)}`,
            type: 'function' as const,
            function: {
              name: b.name ?? '',
              arguments:
                typeof b.input === 'string'
                  ? b.input
                  : JSON.stringify(b.input ?? {}),
            },
          }))
        }
        out.push(assistantMsg)
      }
    } else if (msg.role === 'user') {
      if (typeof msg.content === 'string') {
        out.push({ role: 'user', content: msg.content })
      } else if (Array.isArray(msg.content)) {
        // User content may contain tool_result blocks interleaved with text
        const toolResults = msg.content.filter(
          (b) => b.type === 'tool_result',
        )
        const textParts = msg.content
          .filter((b) => b.type === 'text')
          .map((b) => b.text ?? '')
          .join('')

        // Emit tool result messages first (they are responses to assistant tool_calls)
        for (const tr of toolResults) {
          let resultContent = ''
          if (typeof tr.content === 'string') {
            resultContent = tr.content
          } else if (Array.isArray(tr.content)) {
            resultContent = tr.content
              .filter((b: AnthropicContentBlock) => b.type === 'text')
              .map((b: AnthropicContentBlock) => b.text ?? '')
              .join('')
          }
          out.push({
            role: 'tool',
            tool_call_id: tr.tool_use_id ?? '',
            content: resultContent || 'ok',
          })
        }

        // Then emit text if any
        if (textParts) {
          out.push({ role: 'user', content: textParts })
        }
      }
    }
  }

  return out
}

function convertTools(tools: AnthropicTool[]): OpenAITool[] {
  return tools
    .filter((t) => {
      // Only convert regular tool definitions, skip special types
      // (e.g. computer_20241022, text_editor_20241022, bash_20241022)
      if (t.type && t.type !== 'custom' && !t.input_schema) return false
      return true
    })
    .map((t) => ({
      type: 'function' as const,
      function: {
        name: t.name,
        description: t.description ?? '',
        parameters: t.input_schema ?? { type: 'object', properties: {} },
      },
    }))
}

function buildOpenAIRequestBody(body: AnthropicRequestBody, includeTools = true): unknown {
  const openaiBody: Record<string, unknown> = {
    model: body.model,
    messages: convertMessages(body.messages, body.system),
    stream: body.stream ?? false,
  }

  // Cap max_tokens to a reasonable value (many models reject very large values)
  if (body.max_tokens != null) {
    openaiBody.max_tokens = Math.min(body.max_tokens, 16384)
  }
  if (body.temperature != null) openaiBody.temperature = body.temperature
  if (body.top_p != null) openaiBody.top_p = body.top_p
  if (body.stop_sequences) openaiBody.stop = body.stop_sequences

  // NOTE: Do NOT send top_k — not supported by OpenAI-compatible APIs
  // NOTE: Do NOT send stream_options — many proxies (minimax etc.) reject it

  if (includeTools && body.tools && body.tools.length > 0) {
    openaiBody.tools = convertTools(body.tools)
  }

  return openaiBody
}

// ---------------------------------------------------------------------------
// Response translation: OpenAI → Anthropic
// ---------------------------------------------------------------------------

/** Rewrite the target URL: replace /v1/messages with /v1/chat/completions */
function rewriteUrl(original: string): string {
  // The Anthropic SDK constructs: {ANTHROPIC_BASE_URL}/v1/messages
  // For an OpenAI endpoint we want: {OPENAI_BASE_URL}/chat/completions
  // Since ANTHROPIC_BASE_URL may already include /v1, handle various cases:
  try {
    const u = new URL(original)
    // Replace path ending like /v1/messages or /messages with /v1/chat/completions
    u.pathname = u.pathname
      .replace(/\/v1\/v1\/messages.*$/, '/v1/chat/completions')
      .replace(/\/v1\/messages.*$/, '/v1/chat/completions')
      .replace(/\/messages.*$/, '/v1/chat/completions')
    return u.toString()
  } catch {
    return original.replace(/\/messages.*$/, '/v1/chat/completions')
  }
}

function buildAnthropicNonStreamingResponse(openaiData: any): unknown {
  const choice = openaiData.choices?.[0]
  const message = choice?.message ?? {}
  const content: AnthropicContentBlock[] = []

  // Text content
  if (message.content) {
    content.push({ type: 'text', text: message.content })
  }

  // Tool calls → tool_use blocks
  if (message.tool_calls) {
    for (const tc of message.tool_calls) {
      let parsedArgs: unknown = {}
      try {
        parsedArgs = JSON.parse(tc.function.arguments)
      } catch {
        parsedArgs = tc.function.arguments
      }
      content.push({
        type: 'tool_use',
        id: tc.id,
        name: tc.function.name,
        input: parsedArgs,
      })
    }
  }

  const finishReason = choice?.finish_reason
  let stopReason = 'end_turn'
  if (finishReason === 'tool_calls' || finishReason === 'function_call') {
    stopReason = 'tool_use'
  } else if (finishReason === 'length') {
    stopReason = 'max_tokens'
  } else if (finishReason === 'stop') {
    stopReason = 'end_turn'
  }

  return {
    id: openaiData.id ?? `msg_${Date.now()}`,
    type: 'message',
    role: 'assistant',
    content,
    model: openaiData.model ?? '',
    stop_reason: stopReason,
    stop_sequence: null,
    usage: {
      input_tokens: openaiData.usage?.prompt_tokens ?? 0,
      output_tokens: openaiData.usage?.completion_tokens ?? 0,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
    },
  }
}

// ---------------------------------------------------------------------------
// Streaming translation: OpenAI SSE → Anthropic SSE
// ---------------------------------------------------------------------------

function createAnthropicSSEStream(
  openaiStream: ReadableStream<Uint8Array>,
  model: string,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()

  let sentMessageStart = false
  let sentContentBlockStart = false
  let currentToolIndex = -1
  let toolCallBuffers: Map<
    number,
    { id: string; name: string; args: string }
  > = new Map()
  let buffer = ''

  return new ReadableStream({
    async start(controller) {
      const reader = openaiStream.getReader()

      function emit(event: string, data: unknown) {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        )
      }

      function emitMessageStart() {
        if (sentMessageStart) return
        sentMessageStart = true
        emit('message_start', {
          type: 'message_start',
          message: {
            id: `msg_${Date.now()}`,
            type: 'message',
            role: 'assistant',
            content: [],
            model,
            stop_reason: null,
            stop_sequence: null,
            usage: {
              input_tokens: 0,
              output_tokens: 0,
              cache_creation_input_tokens: 0,
              cache_read_input_tokens: 0,
            },
          },
        })
      }

      function emitTextBlockStart() {
        if (sentContentBlockStart) return
        sentContentBlockStart = true
        emit('content_block_start', {
          type: 'content_block_start',
          index: 0,
          content_block: { type: 'text', text: '' },
        })
      }

      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed || trimmed.startsWith(':')) continue

            if (trimmed.startsWith('data: ')) {
              const dataStr = trimmed.slice(6)
              if (dataStr === '[DONE]') {
                // Ensure message_start was sent
                emitMessageStart()
                // End text block if open
                if (sentContentBlockStart) {
                  emit('content_block_stop', {
                    type: 'content_block_stop',
                    index: 0,
                  })
                }
                // End any tool blocks
                for (const [idx, buf] of toolCallBuffers) {
                  let parsedArgs: unknown = {}
                  try {
                    parsedArgs = JSON.parse(buf.args)
                  } catch {
                    parsedArgs = buf.args
                  }
                  emit('content_block_stop', {
                    type: 'content_block_stop',
                    index: idx + 1,
                  })
                }
                emit('message_delta', {
                  type: 'message_delta',
                  delta: {
                    stop_reason:
                      toolCallBuffers.size > 0 ? 'tool_use' : 'end_turn',
                    stop_sequence: null,
                  },
                  usage: { output_tokens: 0 },
                })
                emit('message_stop', { type: 'message_stop' })
                continue
              }

              let chunk: any
              try {
                chunk = JSON.parse(dataStr)
              } catch {
                continue
              }

              emitMessageStart()

              const delta = chunk.choices?.[0]?.delta
              if (!delta) {
                // usage-only chunk (stream_options.include_usage)
                if (chunk.usage) {
                  // We'll emit usage in the message_delta at [DONE]
                }
                continue
              }

              // Text content
              if (delta.content) {
                emitTextBlockStart()
                emit('content_block_delta', {
                  type: 'content_block_delta',
                  index: 0,
                  delta: { type: 'text_delta', text: delta.content },
                })
              }

              // Tool calls
              if (delta.tool_calls) {
                // Close text block if it was open and we're starting tools
                if (sentContentBlockStart && !toolCallBuffers.size) {
                  emit('content_block_stop', {
                    type: 'content_block_stop',
                    index: 0,
                  })
                }

                for (const tc of delta.tool_calls) {
                  const idx = tc.index ?? 0

                  if (!toolCallBuffers.has(idx)) {
                    // New tool call
                    toolCallBuffers.set(idx, {
                      id: tc.id ?? `toolu_${Date.now()}_${idx}`,
                      name: tc.function?.name ?? '',
                      args: '',
                    })
                    emit('content_block_start', {
                      type: 'content_block_start',
                      index: idx + 1,
                      content_block: {
                        type: 'tool_use',
                        id: toolCallBuffers.get(idx)!.id,
                        name: tc.function?.name ?? '',
                        input: {},
                      },
                    })
                  }

                  if (tc.function?.arguments) {
                    const buf = toolCallBuffers.get(idx)!
                    buf.args += tc.function.arguments
                    emit('content_block_delta', {
                      type: 'content_block_delta',
                      index: idx + 1,
                      delta: {
                        type: 'input_json_delta',
                        partial_json: tc.function.arguments,
                      },
                    })
                  }
                }
              }

              // finish_reason
              const finishReason = chunk.choices?.[0]?.finish_reason
              if (finishReason && finishReason !== null) {
                // Will be handled at [DONE]
              }
            }
          }
        }

        // Flush remaining buffer
        if (buffer.trim()) {
          // handle any remaining data
        }
      } catch (err) {
        controller.error(err)
      } finally {
        controller.close()
      }
    },
  })
}

// ---------------------------------------------------------------------------
// Main custom fetch wrapper
// ---------------------------------------------------------------------------

export function createOpenAICompatFetch(
  innerFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
): (input: RequestInfo | URL, init?: RequestInit) => Promise<Response> {
  return async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    // Only intercept requests to the Anthropic messages endpoint
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : (input as Request).url
    const isMessagesEndpoint = url.includes('/messages')

    if (!isMessagesEndpoint || !init?.body) {
      return innerFetch(input, init)
    }

    // Parse the original Anthropic request body
    let anthropicBody: AnthropicRequestBody
    try {
      const bodyStr =
        typeof init.body === 'string'
          ? init.body
          : new TextDecoder().decode(init.body as BufferSource)
      anthropicBody = JSON.parse(bodyStr)
    } catch {
      return innerFetch(input, init)
    }

    // Build OpenAI request
    const openaiBody = buildOpenAIRequestBody(anthropicBody)
    const newUrl = rewriteUrl(url)

    // Debug logging
    if (process.env.OPENAI_COMPAT_DEBUG) {
      console.error(`[openaiCompat] URL: ${newUrl}`)
      console.error(`[openaiCompat] Model: ${anthropicBody.model}`)
      console.error(`[openaiCompat] Stream: ${anthropicBody.stream}`)
      console.error(`[openaiCompat] Tools: ${anthropicBody.tools?.length ?? 0}`)
      console.error(`[openaiCompat] Messages: ${anthropicBody.messages?.length ?? 0}`)
      console.error(`[openaiCompat] Body keys: ${Object.keys(openaiBody as Record<string, unknown>).join(', ')}`)
    }

    // Rewrite headers: x-api-key → Authorization: Bearer
    const headers = new Headers(init.headers)
    const apiKey = headers.get('x-api-key')
    if (apiKey) {
      headers.delete('x-api-key')
      headers.set('Authorization', `Bearer ${apiKey}`)
    }
    // Remove anthropic-specific headers that may cause issues
    headers.delete('anthropic-version')
    headers.delete('anthropic-beta')
    headers.set('Content-Type', 'application/json')

    const newInit: RequestInit = {
      ...init,
      method: 'POST',
      headers,
      body: JSON.stringify(openaiBody),
    }

    let response = await innerFetch(newUrl, newInit)

    // If 400 and we sent tools, retry without tools (some models don't support function calling)
    if (response.status === 400 && anthropicBody.tools && anthropicBody.tools.length > 0) {
      if (process.env.OPENAI_COMPAT_DEBUG) {
        const errBody = await response.clone().text()
        console.error(`[openaiCompat] 400 with tools, retrying without. Error: ${errBody}`)
      }
      const openaiBodyNoTools = buildOpenAIRequestBody(anthropicBody, false)
      const retryInit: RequestInit = {
        ...init,
        method: 'POST',
        headers,
        body: JSON.stringify(openaiBodyNoTools),
      }
      response = await innerFetch(newUrl, retryInit)
    }

    if (!response.ok) {
      // Pass through error responses, but wrap in a format the SDK understands
      const errorBody = await response.text()
      if (process.env.OPENAI_COMPAT_DEBUG) {
        console.error(`[openaiCompat] Error ${response.status}: ${errorBody}`)
      }
      return new Response(
        JSON.stringify({
          type: 'error',
          error: {
            type: response.status === 401 ? 'authentication_error' : 'api_error',
            message: `OpenAI-compatible API error (${response.status}): ${errorBody}`,
          },
        }),
        {
          status: response.status,
          statusText: response.statusText,
          headers: new Headers({
            'Content-Type': 'application/json',
          }),
        },
      )
    }

    if (anthropicBody.stream) {
      // Streaming: translate OpenAI SSE → Anthropic SSE
      if (!response.body) {
        return new Response('No response body for streaming', { status: 500 })
      }

      const translatedStream = createAnthropicSSEStream(
        response.body,
        anthropicBody.model,
      )

      return new Response(translatedStream, {
        status: 200,
        headers: new Headers({
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
          'request-id':
            response.headers.get('request-id') ??
            response.headers.get('x-request-id') ??
            `req_${Date.now()}`,
        }),
      })
    } else {
      // Non-streaming: translate the full response
      const openaiData = await response.json()
      const anthropicResponse = buildAnthropicNonStreamingResponse(openaiData)

      return new Response(JSON.stringify(anthropicResponse), {
        status: 200,
        headers: new Headers({
          'Content-Type': 'application/json',
          'request-id': response.headers.get('request-id') ?? `req_${Date.now()}`,
        }),
      })
    }
  }
}

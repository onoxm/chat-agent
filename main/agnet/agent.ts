import { ChatOpenAI } from '@langchain/openai'
import { AgentOptions } from '@types'

export const createModel = (option: Omit<AgentOptions, 'messages'>) => {
  return createOpenAIModel(option)
}

const createOpenAIModel = ({
  model,
  url,
  apiKey
}: Omit<AgentOptions, 'messages'>) => {
  return new ChatOpenAI({
    model,
    apiKey,
    configuration: {
      baseURL: url
    },
    temperature: 0.5
  })
}

import dotenv from 'dotenv'

dotenv.config()

interface Env {
  NODE_ENV: string
  PORT: number
  LANGBLY_API_KEY: string
}

const env: Env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: Number(process.env.PORT ?? 3000),
  LANGBLY_API_KEY: (process.env.LANGBLY_API_KEY ?? process.env.API_KEY) as string,
}

if (!env.LANGBLY_API_KEY) {
  console.warn('⚠️ LANGBLY_API_KEY is not defined in environment variables')
}

export default env

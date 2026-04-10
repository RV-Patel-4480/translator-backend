import Langbly from "langbly";
import env from "./env";

// Initialize the Langbly client
const client: Langbly = new Langbly({
    apiKey: env.LANGBLY_API_KEY,
    baseUrl: "https://api.langbly.com",
    maxRetries: 3,
})

export { client }
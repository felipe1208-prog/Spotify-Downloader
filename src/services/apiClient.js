import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5050'

const apiClient = axios.create({
  baseURL,
  timeout: 120000
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      return Promise.reject(
        new Error(
          'No pudimos conectarnos con el servidor en este momento. Si estuvo inactivo, puede tardar unos segundos en despertar; inténtalo de nuevo.'
        )
      )
    }

    const serverMessage = error.response.data?.message
    if (serverMessage) {
      return Promise.reject(new Error(serverMessage))
    }

    return Promise.reject(
      new Error('Ocurrió un problema al procesar tu solicitud. Inténtalo de nuevo.')
    )
  }
)

export default apiClient

import { initBotId } from 'botid/client/core'

// Vercel BotID: invisible bot detection for the contact form. Server actions POST
// to the page they're on, so protect every page that renders <ContactForm />.
// submitContactForm checks the verdict with checkBotId().
initBotId({
  protect: [
    { path: '/contact', method: 'POST' },
    { path: '/eileen-jonah', method: 'POST' },
    { path: '/listings/*', method: 'POST' }
  ]
})

export const landingUrl = 'https://togetherlist.eu/'
export const socialImage = 'https://togetherlist.eu/social-card.png'
export function landingSchema(description: string, faq: { question: string; answer: string }[]) {
    return [
        { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'TogetherList', url: landingUrl, description, applicationCategory: 'ProductivityApplication', operatingSystem: 'Web browser', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) },
    ]
}

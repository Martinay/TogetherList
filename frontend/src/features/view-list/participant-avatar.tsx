export default function ParticipantAvatar({ name, decorative = false }: { name: string; decorative?: boolean }) {
    let hash = 0
    for (const character of name) hash = (Math.imul(31, hash) + character.codePointAt(0)!) >>> 0

    return (
        <span className="participant-avatar" data-color={hash % 5} title={name} aria-hidden={decorative || undefined}>
            <span aria-hidden="true">{Array.from(name.trim())[0]?.toLocaleUpperCase()}</span>
            {!decorative && <span className="sr-only">{name}</span>}
        </span>
    )
}

import OfflineStatus from '../offline/OfflineStatus'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { EnterNameStep, AddParticipantsStep } from './wizard-steps'
import { apiPost } from '../../api/client'

type WizardStep = 'listName' | 'creatorName' | 'participants'

interface CreateListResponse {
    listId: string
}

function CreateListPage() {
    const navigate = useNavigate()
    const { state } = useLocation()
    const prefill = typeof state?.listName === 'string' ? state.listName : ''
    const { t } = useTranslation()
    const [error, setError] = useState('')
    const [creationId] = useState(() => crypto.randomUUID())
    const [managementToken] = useState(() => Array.from(crypto.getRandomValues(new Uint8Array(32)),
        byte => byte.toString(16).padStart(2, '0')).join(''))
    const [step, setStep] = useState<WizardStep>('listName')
    const [listName, setListName] = useState(prefill)
    const [creatorName, setCreatorName] = useState('')
    const [isCreating, setIsCreating] = useState(false)

    const handleListNameSubmit = (name: string) => {
        setListName(name)
        setStep('creatorName')
    }

    const handleCreatorNameSubmit = (name: string) => {
        setCreatorName(name)
        setStep('participants')
    }

    const handleBackToCreator = () => {
        setStep('creatorName')
    }

    const handleCreate = async (participants: string[]) => {
        if (!navigator.onLine) { setError(t('offline.createUnavailable')); return }
        setError('')
        setIsCreating(true)

        try {
            const data = await apiPost<CreateListResponse>('/list/create', {
                managementToken,
                name: listName,
                creator: creatorName,
                participants: participants,
            }, creationId)

            // Store creator name in localStorage for this list
            localStorage.setItem(`list:${data.listId}:username`, creatorName)

            navigate(`/list/${data.listId}`, { replace: true })
        } catch (error) {
            console.error('Error creating list:', error)
            setError(t('offline.createFailed'))
            setIsCreating(false)
        }
    }

    return (
        <>
        <header className="sync-header"><OfflineStatus /></header>
        <main className="flex-1 flex flex-col items-center justify-center p-8 relative overflow-hidden">
            {/* Radial glow background */}
            <div className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] bg-[radial-gradient(ellipse_at_center,var(--color-accent-glow)_0%,transparent_50%)] opacity-60 animate-pulse" />

            <div className="relative z-10 w-full max-w-[400px]">
                {error && <p role="alert" className="text-error mb-4">{error}</p>}
                <AnimatePresence mode="wait">
                    {step === 'listName' && (
                        <EnterNameStep
                            key="listName"
                            onNext={handleListNameSubmit}
                            initialName={listName}
                            titleKey="createList.step0Title"
                            placeholderKey="createList.step0Placeholder"
                            nextKey="createList.step0Next"
                        />
                    )}
                    {step === 'creatorName' && (
                        <EnterNameStep key="creatorName" onNext={handleCreatorNameSubmit} initialName={creatorName} onBack={prefill ? () => setStep('listName') : undefined} />
                    )}
                    {step === 'participants' && (
                        <AddParticipantsStep
                            key="participants"
                            creatorName={creatorName}
                            onBack={handleBackToCreator}
                            onCreate={handleCreate}
                            isCreating={isCreating}
                        />
                    )}
                </AnimatePresence>
            </div>
        </main>
        </>
    )
}

export default CreateListPage

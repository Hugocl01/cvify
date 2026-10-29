'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useTranslations } from 'next-intl'
import { User, Camera } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { FieldGroup, Field, FieldLabel, FieldError } from '@/components/ui/field'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { fileToResizedDataUrl } from '@/lib/image'
import { emailError, urlError } from '@/lib/validation'
import dynamic from 'next/dynamic'
import type { PersonalInfo } from '@/types/resume'

const PhotoCropDialog = dynamic(() => import('./photo-crop-dialog').then((m) => m.PhotoCropDialog), { ssr: false })

interface PersonalInfoFormProps {
  data: PersonalInfo
  onChange: (field: keyof PersonalInfo, value: string | null) => void
}

export function PersonalInfoForm({ data, onChange }: PersonalInfoFormProps) {
  const t = useTranslations('forms.personalInfo')
  const tValidation = useTranslations('forms.validation')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [cropSrc, setCropSrc] = useState<string | null>(null)
  const emailErr = emailError(data.email)
  const urlErr = urlError(data.website)

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-selecting the same file after a remove
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error(t('invalidImageFile'))
      return
    }

    setIsProcessing(true)
    try {
      // Keep a higher-res copy to crop from; the crop step produces the final ~400px photo.
      const dataUrl = await fileToResizedDataUrl(file, 900, 0.9)
      setCropSrc(dataUrl)
    } catch {
      toast.error(t('imageProcessingError'))
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <FieldGroup className="gap-4">
      {/* Photo Upload */}
      <Field className="items-center">
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            aria-label={data.photo ? t('changePhoto') : t('uploadPhoto')}
            className="group relative w-24 h-24 rounded-full bg-muted border border-border overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
          >
            {isProcessing ? (
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="w-5 h-5 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" />
              </span>
            ) : (
              <Avatar className="w-full h-full rounded-none">
                <AvatarImage src={data.photo ?? undefined} alt={t('profilePhotoAlt')} className="object-cover" />
                <AvatarFallback className="rounded-none bg-transparent">
                  <User className="w-8 h-8 text-muted-foreground" strokeWidth={1.5} />
                </AvatarFallback>
              </Avatar>
            )}
            {!isProcessing && (
              <span className="absolute inset-0 flex items-center justify-center bg-foreground/0 group-hover:bg-foreground/20 transition-colors">
                <Camera className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </span>
            )}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />

          {data.photo && (
            <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <button type="button" className="hover:text-foreground transition-colors" onClick={() => setCropSrc(data.photo)}>
                {t('reframe')}
              </button>
              <span className="text-border">·</span>
              <button type="button" className="hover:text-destructive transition-colors" onClick={() => onChange('photo', null)}>
                {t('remove')}
              </button>
            </div>
          )}
        </div>

        <PhotoCropDialog
          src={cropSrc}
          onCancel={() => setCropSrc(null)}
          onConfirm={(cropped) => {
            onChange('photo', cropped)
            setCropSrc(null)
          }}
        />
      </Field>

      <Field>
        <FieldLabel>{t('fullNameLabel')}</FieldLabel>
        <Input
          placeholder={t('fullNamePlaceholder')}
          value={data.fullName}
          onChange={(e) => onChange('fullName', e.target.value)}
        />
      </Field>

      <Field>
        <FieldLabel>{t('jobTitleLabel')}</FieldLabel>
        <Input
          placeholder={t('jobTitlePlaceholder')}
          value={data.jobTitle}
          onChange={(e) => onChange('jobTitle', e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field>
          <FieldLabel>{t('emailLabel')}</FieldLabel>
          <Input
            type="email"
            placeholder={t('emailPlaceholder')}
            value={data.email}
            aria-invalid={emailErr != null}
            onChange={(e) => onChange('email', e.target.value)}
          />
          <FieldError>{emailErr && tValidation(emailErr)}</FieldError>
        </Field>

        <Field>
          <FieldLabel>{t('phoneLabel')}</FieldLabel>
          <Input
            type="tel"
            placeholder={t('phonePlaceholder')}
            value={data.phone}
            onChange={(e) => onChange('phone', e.target.value)}
          />
        </Field>
      </div>

      <Field>
        <FieldLabel>{t('locationLabel')}</FieldLabel>
        <Input
          placeholder={t('locationPlaceholder')}
          value={data.location}
          onChange={(e) => onChange('location', e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field>
          <FieldLabel>{t('websiteLabel')}</FieldLabel>
          <Input
            type="text"
            inputMode="url"
            placeholder={t('websitePlaceholder')}
            value={data.website}
            aria-invalid={urlErr != null}
            onChange={(e) => onChange('website', e.target.value)}
          />
          <FieldError>{urlErr && tValidation(urlErr)}</FieldError>
        </Field>

        <Field>
          <FieldLabel>{t('linkedinLabel')}</FieldLabel>
          <Input
            placeholder={t('linkedinPlaceholder')}
            value={data.linkedin}
            onChange={(e) => onChange('linkedin', e.target.value)}
          />
        </Field>
      </div>
    </FieldGroup>
  )
}

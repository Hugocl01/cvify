'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { User, Camera, X, Crop } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import { fileToResizedDataUrl } from '@/lib/image'
import { PhotoCropDialog } from './photo-crop-dialog'
import type { PersonalInfo } from '@/types/resume'

interface PersonalInfoFormProps {
  data: PersonalInfo
  onChange: (field: keyof PersonalInfo, value: string | null) => void
}

export function PersonalInfoForm({ data, onChange }: PersonalInfoFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [cropSrc, setCropSrc] = useState<string | null>(null)

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-selecting the same file after a remove
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('El archivo seleccionado no es una imagen.')
      return
    }

    setIsProcessing(true)
    try {
      // Keep a higher-res copy to crop from; the crop step produces the final ~400px photo.
      const dataUrl = await fileToResizedDataUrl(file, 900, 0.9)
      setCropSrc(dataUrl)
    } catch {
      toast.error('No se pudo procesar la imagen. Probá con otro archivo.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <FieldGroup className="gap-4">
      {/* Photo Upload */}
      <Field className="items-center">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-muted border-2 border-dashed border-border flex items-center justify-center overflow-hidden">
            {isProcessing ? (
              <div className="w-5 h-5 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" />
            ) : data.photo ? (
              <img
                src={data.photo}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-8 h-8 text-muted-foreground" />
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />
          <div className="absolute -bottom-1 -right-1 flex gap-1">
            <Button
              type="button"
              size="icon-sm"
              variant="secondary"
              className="rounded-full shadow-md"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="w-3.5 h-3.5" />
            </Button>
            {data.photo && (
              <>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="secondary"
                  aria-label="Reencuadrar foto"
                  className="rounded-full shadow-md"
                  onClick={() => setCropSrc(data.photo)}
                >
                  <Crop className="w-3.5 h-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="destructive"
                  aria-label="Quitar foto"
                  className="rounded-full shadow-md"
                  onClick={() => onChange('photo', null)}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </>
            )}
          </div>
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
        <FieldLabel>Nombre completo</FieldLabel>
        <Input
          placeholder="Juan Pérez"
          value={data.fullName}
          onChange={(e) => onChange('fullName', e.target.value)}
        />
      </Field>

      <Field>
        <FieldLabel>Puesto / Cargo</FieldLabel>
        <Input
          placeholder="Desarrollador Frontend"
          value={data.jobTitle}
          onChange={(e) => onChange('jobTitle', e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field>
          <FieldLabel>Email</FieldLabel>
          <Input
            type="email"
            placeholder="juan@ejemplo.com"
            value={data.email}
            onChange={(e) => onChange('email', e.target.value)}
          />
        </Field>

        <Field>
          <FieldLabel>Teléfono</FieldLabel>
          <Input
            type="tel"
            placeholder="+34 612 345 678"
            value={data.phone}
            onChange={(e) => onChange('phone', e.target.value)}
          />
        </Field>
      </div>

      <Field>
        <FieldLabel>Ubicación</FieldLabel>
        <Input
          placeholder="Madrid, España"
          value={data.location}
          onChange={(e) => onChange('location', e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field>
          <FieldLabel>Sitio web (opcional)</FieldLabel>
          <Input
            type="url"
            placeholder="https://miportfolio.com"
            value={data.website}
            onChange={(e) => onChange('website', e.target.value)}
          />
        </Field>

        <Field>
          <FieldLabel>LinkedIn (opcional)</FieldLabel>
          <Input
            placeholder="linkedin.com/in/usuario"
            value={data.linkedin}
            onChange={(e) => onChange('linkedin', e.target.value)}
          />
        </Field>
      </div>
    </FieldGroup>
  )
}

'use client'

import { useRef } from 'react'
import { User, Camera, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import type { PersonalInfo } from '@/types/resume'

interface PersonalInfoFormProps {
  data: PersonalInfo
  onChange: (field: keyof PersonalInfo, value: string | null) => void
}

export function PersonalInfoForm({ data, onChange }: PersonalInfoFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        onChange('photo', reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  return (
    <FieldGroup className="gap-4">
      {/* Photo Upload */}
      <Field className="items-center">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-muted border-2 border-dashed border-border flex items-center justify-center overflow-hidden">
            {data.photo ? (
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
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="w-3.5 h-3.5" />
            </Button>
            {data.photo && (
              <Button
                type="button"
                size="icon-sm"
                variant="destructive"
                className="rounded-full shadow-md"
                onClick={() => onChange('photo', null)}
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>
      </Field>

      <Field>
        <FieldLabel>Nombre completo</FieldLabel>
        <Input
          placeholder="Juan Perez"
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
          <FieldLabel>Telefono</FieldLabel>
          <Input
            type="tel"
            placeholder="+34 612 345 678"
            value={data.phone}
            onChange={(e) => onChange('phone', e.target.value)}
          />
        </Field>
      </div>

      <Field>
        <FieldLabel>Ubicacion</FieldLabel>
        <Input
          placeholder="Madrid, Espana"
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

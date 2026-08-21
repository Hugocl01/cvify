'use client'

import { Plus, Trash2, Award } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import type { Certification } from '@/types/resume'

interface CertificationsFormProps {
  certifications: Certification[]
  onAdd: () => void
  onUpdate: (id: string, field: keyof Certification, value: string) => void
  onRemove: (id: string) => void
}

export function CertificationsForm({ certifications, onAdd, onUpdate, onRemove }: CertificationsFormProps) {
  return (
    <div className="space-y-4">
      {certifications.length === 0 ? (
        <div className="text-center py-6 border border-dashed rounded-lg bg-muted/30">
          <Award className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground mb-3">No hay certificaciones agregadas</p>
          <Button type="button" variant="outline" size="sm" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-1" />
            Agregar certificacion
          </Button>
        </div>
      ) : (
        <>
          {certifications.map((cert, index) => (
            <div
              key={cert.id}
              className="item-enter p-4 border rounded-lg bg-card space-y-4 relative"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">
                  Certificacion {index + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => onRemove(cert.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <FieldGroup className="gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>Nombre del certificado</FieldLabel>
                    <Input
                      placeholder="AWS Solutions Architect"
                      value={cert.name}
                      onChange={(e) => onUpdate(cert.id, 'name', e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel>Emisor</FieldLabel>
                    <Input
                      placeholder="Amazon Web Services"
                      value={cert.issuer}
                      onChange={(e) => onUpdate(cert.id, 'issuer', e.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>Fecha de obtencion</FieldLabel>
                    <Input
                      type="month"
                      value={cert.date}
                      onChange={(e) => onUpdate(cert.id, 'date', e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel>URL del certificado (opcional)</FieldLabel>
                    <Input
                      type="url"
                      placeholder="https://credential.net/..."
                      value={cert.url}
                      onChange={(e) => onUpdate(cert.id, 'url', e.target.value)}
                    />
                  </Field>
                </div>
              </FieldGroup>
            </div>
          ))}

          <Button type="button" variant="outline" className="w-full" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Agregar otra certificacion
          </Button>
        </>
      )}
    </div>
  )
}

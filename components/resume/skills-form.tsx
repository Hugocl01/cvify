'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus, X, Sparkles } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'

interface SkillsFormProps {
  skills: string[]
  onAdd: (skill: string) => void
  onRemove: (skill: string) => void
}

export function SkillsForm({ skills, onAdd, onRemove }: SkillsFormProps) {
  const t = useTranslations('forms.skills')
  const [inputValue, setInputValue] = useState('')

  const handleAddSkill = () => {
    if (inputValue.trim()) {
      onAdd(inputValue.trim())
      setInputValue('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddSkill()
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <Input
          aria-label={t('inputLabel')}
          placeholder={t('placeholder')}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Button type="button" onClick={handleAddSkill} disabled={!inputValue.trim()}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {skills.length === 0 ? (
        <Empty className="border bg-muted/30 gap-3 md:p-8">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Sparkles />
            </EmptyMedia>
            <EmptyTitle className="text-sm font-normal text-muted-foreground">{t('emptyHint')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {skills.map((skill) => (
            <Badge
              key={skill}
              variant="secondary"
              className="item-enter px-3 py-1.5 text-sm gap-1.5 group"
            >
              {skill}
              <button
                type="button"
                onClick={() => onRemove(skill)}
                className="hover:text-destructive transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}

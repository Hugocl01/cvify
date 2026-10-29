'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { ResumeDocument } from '@/types/document'

interface PullFromResumeButtonProps {
  resumes: ResumeDocument[]
  onPull: (resume: ResumeDocument) => void
}

export function PullFromResumeButton({ resumes, onPull }: PullFromResumeButtonProps) {
  const t = useTranslations('coverLetter.pullFromResume')

  if (resumes.length === 0) {
    return (
      <Button type="button" variant="outline" size="sm" disabled title={t('empty')}>
        <Wand2 className="w-4 h-4 mr-1.5" />
        {t('button')}
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Wand2 className="w-4 h-4 mr-1.5" />
          {t('button')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {resumes.map((resume) => (
          <DropdownMenuItem
            key={resume.id}
            onClick={() => {
              onPull(resume)
              toast.success(t('pulled', { name: resume.name }))
            }}
          >
            <span className="truncate">{resume.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

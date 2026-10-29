import { SiteNav } from '@/components/marketing/site-nav'
import { Footer } from '@/components/marketing/footer'
import { Reveal } from '@/components/marketing/reveal'
import { LegalToc } from './legal-toc'

export interface LegalContent {
  title: string
  updated: string
  intro: string
  sections: { heading: string; body: string[] }[]
}

export function LegalPage({ content }: { content: LegalContent }) {
  const sections = content.sections.map((section, i) => ({ ...section, slug: `section-${i}` }))

  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <main id="main" tabIndex={-1} className="max-w-4xl mx-auto px-6 md:px-8 py-16 md:py-20 outline-none">
        <Reveal>
          <h1 className="font-editorial text-3xl tracking-tight mb-2">{content.title}</h1>
          <p className="text-xs text-muted-foreground mb-6">{content.updated}</p>
          <p className="text-sm text-muted-foreground leading-relaxed mb-12 max-w-xl">{content.intro}</p>
        </Reveal>

        <div className="flex gap-12">
          <LegalToc sections={sections} />

          <div className="space-y-10 max-w-xl">
            {sections.map((section, i) => (
              <Reveal key={section.slug} delay={Math.min(i * 40, 200)}>
                <div id={section.slug} className="scroll-mt-24">
                  <h2 className="text-[15px] font-medium tracking-tight mb-2.5">{section.heading}</h2>
                  {section.body.map((paragraph, j) => (
                    <p key={j} className="text-sm text-muted-foreground leading-relaxed mb-2.5">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

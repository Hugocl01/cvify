import { Inter, Lora, IBM_Plex_Mono, Playfair_Display, Quicksand, Outfit } from 'next/font/google'

// Registered here (not in the root layout) so their @font-face rules and preloads are
// only shipped to the routes that render CV templates — the editor and the share view —
// instead of every landing/legal/gallery visit. The CSS family names these register
// ('Inter', 'Lora', …) are the ones FONT_FAMILY_STACKS refers to, so nothing is applied
// via className; the exported class list is only there to keep the imports from being
// dropped. next/font requires each loader to be assigned to its own module-scope const.
const inter = Inter({ subsets: ['latin'], variable: '--font-tpl-inter' })
const lora = Lora({ subsets: ['latin'], variable: '--font-tpl-lora' })
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-tpl-plex' })
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-tpl-playfair' })
const quicksand = Quicksand({ subsets: ['latin'], variable: '--font-tpl-quicksand' })
const outfit = Outfit({ subsets: ['latin'], variable: '--font-tpl-outfit' })

export const templateFontVariables = [inter, lora, plexMono, playfair, quicksand, outfit]
  .map((font) => font.variable)
  .join(' ')

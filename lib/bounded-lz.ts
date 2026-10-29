/**
 * lz-string's URI-safe decompression, with a cap on how much text it may produce.
 *
 * Why not just call `decompressFromEncodedURIComponent`? An LZ stream can describe an enormous output in a
 * few hundred bytes (a "decompression bomb"). lz-string has no limit, so opening a crafted share link would
 * freeze the tab for minutes. This is the same algorithm (and reads the same format that `compressToEncodedURIComponent`
 * writes), but gives up as soon as the output would exceed `maxLength`.
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$'
const VALUE = new Map<string, number>([...ALPHABET].map((char, index) => [char, index]))
const RESET = 32 // 6 bits per character

export function decompressUriBounded(raw: string, maxLength: number): string | null {
  if (!raw) return null
  const input = raw.replace(/ /g, '+')
  const length = input.length

  let value = VALUE.get(input.charAt(0)) ?? 0
  let position = RESET
  let index = 1

  const readBits = (count: number): number => {
    let bits = 0
    for (let power = 1, i = 0; i < count; i++, power <<= 1) {
      if ((value & position) > 0) bits |= power
      position >>= 1
      if (position === 0) {
        position = RESET
        value = VALUE.get(input.charAt(index++)) ?? 0
      }
    }
    return bits
  }

  const dictionary: string[] = ['0', '1', '2']
  let enlargeIn = 4
  let numBits = 3

  let first: string
  switch (readBits(2)) {
    case 0:
      first = String.fromCharCode(readBits(8))
      break
    case 1:
      first = String.fromCharCode(readBits(16))
      break
    default:
      return null
  }
  dictionary[3] = first
  let previous = first
  const out: string[] = [first]
  let total = first.length

  while (true) {
    if (index > length) return null

    let code = readBits(numBits)
    switch (code) {
      case 0:
        dictionary.push(String.fromCharCode(readBits(8)))
        code = dictionary.length - 1
        enlargeIn--
        break
      case 1:
        dictionary.push(String.fromCharCode(readBits(16)))
        code = dictionary.length - 1
        enlargeIn--
        break
      case 2:
        return out.join('')
    }

    if (enlargeIn === 0) {
      enlargeIn = 2 ** numBits
      numBits++
    }

    let entry: string
    if (code < dictionary.length && dictionary[code] !== undefined && code > 2) entry = dictionary[code]
    else if (code === dictionary.length) entry = previous + previous.charAt(0)
    else return null

    total += entry.length
    if (total > maxLength) return null
    out.push(entry)

    dictionary.push(previous + entry.charAt(0))
    enlargeIn--
    previous = entry

    if (enlargeIn === 0) {
      enlargeIn = 2 ** numBits
      numBits++
    }
  }
}

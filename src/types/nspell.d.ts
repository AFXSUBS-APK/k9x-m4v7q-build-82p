declare module 'nspell' {
  export interface NSpellSpellResult {
    correct: boolean;
    forbidden?: boolean;
    warn?: boolean;
  }

  export interface NSpellInstance {
    correct(value: string): boolean;
    suggest(value: string): string[];
    spell(value: string): NSpellSpellResult;
    add(value: string, model?: string): NSpellInstance;
    remove(value: string): NSpellInstance;
    wordCharacters(): string | undefined;
    personal(buf: string): NSpellInstance;
  }

  function nspell(aff: string | Uint8Array, dic: string | Uint8Array): NSpellInstance;
  export default nspell;
}

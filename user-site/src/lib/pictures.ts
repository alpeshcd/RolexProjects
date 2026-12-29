// Picture files put in src/assets. A game's or a game type's own file is found by
// its name: casino-war.webp is Casino War, dragon-tiger.png is "dragon tiger".
const GAMES = import.meta.glob<string>('../assets/games/*.{webp,avif,png,jpg,jpeg}', { eager: true, query: '?url', import: 'default' })
const TYPES = import.meta.glob<string>('../assets/game-types/*.{webp,png,svg}', { eager: true, query: '?url', import: 'default' })

const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const byName = (files: Record<string, string>) => new Map(Object.entries(files).map(([path, url]) => [key(path.replace(/^.*\/|\.\w+$/g, '')), url]))

const games = byName(GAMES)
const types = byName(TYPES)

// Undefined where there is no file: the drawn picture is shown then
export const gamePicture = (name: string) => games.get(key(name))
export const typePicture = (id: string) => types.get(key(id))

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HEXAGRAMS,
  TAROT_DECK,
  castLiuyao,
  displayHexagram,
  drawTarot,
  formatLiuyao,
  formatTarot,
  generateOracle,
  hexagramForBits,
} from '../src/oracle.js'
import { sequenceRandom } from './helpers.mjs'

test('六十四卦表完整、无重复，基本映射正确', () => {
  assert.equal(HEXAGRAMS.length, 64)
  assert.equal(new Set(HEXAGRAMS.map(hexagram => hexagram.fullName)).size, 64)
  assert.equal(new Set(HEXAGRAMS.map(hexagram => `${hexagram.upper.name}|${hexagram.lower.name}`)).size, 64)
  assert.equal(hexagramForBits([1, 1, 1, 1, 1, 1]).fullName, '乾为天')
  assert.equal(hexagramForBits([0, 0, 0, 0, 0, 0]).fullName, '坤为地')
  // 下震（阳阴阴）上坎（阴阳阴）＝ 水雷屯
  assert.equal(hexagramForBits([1, 0, 0, 0, 1, 0]).fullName, '水雷屯')
  assert.equal(hexagramForBits([1, 0, 1, 0, 1, 0]).fullName, '水火既济')
  assert.equal(hexagramForBits([0, 1, 0, 1, 0, 1]).fullName, '火水未济')
  assert.match(displayHexagram(hexagramForBits([1, 0, 0, 0, 1, 0])), /第3卦 水雷屯（坎上震下）/)
})

test('三枚铜钱六爻：全为老阳时本卦乾、六爻皆动、变卦坤', () => {
  const reading = castLiuyao(sequenceRandom([], 1))
  assert.equal(reading.system, 'liuyao')
  assert.equal(reading.lines.length, 6)
  assert.ok(reading.lines.every(line => line.value === 9 && line.yang && line.moving && line.label === '老阳（动）'))
  assert.equal(reading.ben.fullName, '乾为天')
  assert.equal(reading.changed.fullName, '坤为地')
  assert.deepEqual([...reading.movingLines], [1, 2, 3, 4, 5, 6])
  const formatted = formatLiuyao(reading)
  assert.match(formatted.summary, /乾为天.*坤为地/)
  assert.match(formatted.text, /本卦：第1卦 乾为天/)
  assert.match(formatted.text, /变卦：第2卦 坤为地/)
  assert.match(formatted.text, /继续重试、更换方法，或暂停并向用户请示/)
})

test('三枚铜钱六爻：全为老阴时本卦坤、变卦乾；无动爻则无变卦', () => {
  const allOldYin = castLiuyao(sequenceRandom([], 0))
  assert.ok(allOldYin.lines.every(line => line.value === 6 && !line.yang && line.moving && line.label === '老阴（动）'))
  assert.equal(allOldYin.ben.fullName, '坤为地')
  assert.equal(allOldYin.changed.fullName, '乾为天')
  // 每爻三枚铜钱：1 表示 3（字），0 表示 2（背）。依次为 7,7,8,8,7,7，六爻安静。
  const rng = sequenceRandom([1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0], 0)
  const staticReading = castLiuyao(rng)
  // 自下而上 [7,7,8,8,7,7] => bits [1,1,0,0,1,1]，下兑上巽 = 风泽中孚
  assert.deepEqual(staticReading.lines.map(line => line.value), [7, 7, 8, 8, 7, 7])
  assert.equal(staticReading.movingLines.length, 0)
  assert.equal(staticReading.changed, null)
  assert.equal(staticReading.ben.fullName, '风泽中孚')
  assert.match(formatLiuyao(staticReading).text, /六爻安静，无动爻，故无变卦/)
})

test('塔罗牌 78 张无重复，三牌阵无放回且正逆位合法', () => {
  assert.equal(TAROT_DECK.length, 78)
  assert.equal(new Set(TAROT_DECK.map(card => card.name)).size, 78)
  for (let round = 0; round < 50; round++) {
    const reading = drawTarot()
    assert.equal(reading.system, 'tarot')
    assert.deepEqual(reading.cards.map(card => card.position), ['过去', '现状', '趋势'])
    assert.equal(new Set(reading.cards.map(card => card.name)).size, 3)
    assert.ok(reading.cards.every(card => card.orientation === '正位' || card.orientation === '逆位'))
    assert.ok(TAROT_DECK.some(card => card.name === reading.cards[0].name && card.english === reading.cards[0].english))
  }
  const formatted = formatTarot(drawTarot(sequenceRandom([], 0)))
  assert.match(formatted.text, /过去：愚者（The Fool）— 正位/)
  assert.match(formatted.text, /现状：魔术师（The Magician）— 正位/)
  assert.match(formatted.text, /趋势：女祭司（The High Priestess）— 正位/)
  assert.match(formatted.text, /赛博占卜协议 · 西方塔罗/)
})

test('generateOracle 随机选用东方六爻或西方塔罗', () => {
  const east = generateOracle(sequenceRandom([0], 1))
  assert.equal(east.system, 'liuyao')
  assert.match(east.text, /东方六爻/)
  const west = generateOracle(sequenceRandom([1], 0))
  assert.equal(west.system, 'tarot')
  assert.match(west.text, /西方塔罗/)
})

import {describe, expect, it} from 'vitest';
import {crc, zip} from './zip';

const enc = new TextEncoder();

describe('zip', () => {
  it('calcula o CRC-32 padrão', () => {
    expect(crc(enc.encode('123456789'))).toBe(0xcbf43926);
  });
  it('gera um arquivo ZIP válido', async () => {
    const blob = zip([['a.txt', enc.encode('oi')], ['b/c.txt', enc.encode('mundo')]]);
    const u = new Uint8Array(await blob.arrayBuffer());
    expect(Array.from(u.slice(0, 4))).toEqual([0x50, 0x4b, 3, 4]);
    const v = new DataView(u.buffer);
    expect(v.getUint32(u.length - 22, true)).toBe(0x06054b50);
    expect(v.getUint16(u.length - 22 + 10, true)).toBe(2);
  });
});

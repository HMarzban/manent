/** Read a local ZIP entry from the stored browser backup or a compressed project. */
export function readZipEntry(
  bytes: Uint8Array<ArrayBuffer>,
  name: string,
): Uint8Array<ArrayBuffer> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  let header = 0;
  while (view.getUint32(header, true) === 0x04034b50) {
    const length = view.getUint32(header + 18, true);
    const start = header + 30;
    const end = start + view.getUint16(header + 26, true);
    const offset = end + view.getUint16(header + 28, true);
    if (new TextDecoder().decode(bytes.subarray(start, end)) === name) {
      const data = bytes.subarray(offset, offset + length);
      return view.getUint16(header + 8, true) === 0
        ? data
        : Bun.inflateSync(data);
    }
    header = offset + length;
  }
  throw new RangeError(`missing ${name}`);
}

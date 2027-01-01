import { crc32 } from "node:zlib";

/**
 * A ZIP written piece by piece, so hundreds of photos never sit in memory together.
 * Files are stored as they are: photos are already compressed.
 * shortcut: no ZIP64, so at most 65,535 files and 4 GB; switch to a library if an album can pass that.
 */
export async function* zip(files: AsyncIterable<{ name: string; data: Uint8Array; at: string }>) {
  const index: Buffer[] = [];
  let offset = 0;
  for await (const { name, data, at } of files) {
    const path = Buffer.from(name);
    const d = new Date(new Date(at).getTime() + 4 * 3_600_000); // Tbilisi time, like the site
    const head = Buffer.alloc(26);
    head.writeUInt16LE(20, 0); // needs ZIP 2.0
    head.writeUInt16LE(0x0800, 2); // names are UTF-8
    head.writeUInt16LE((d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1), 6);
    head.writeUInt16LE(((d.getUTCFullYear() - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate(), 8);
    head.writeUInt32LE(crc32(data), 10);
    head.writeUInt32LE(data.length, 14);
    head.writeUInt32LE(data.length, 18);
    head.writeUInt16LE(path.length, 22);
    const tail = Buffer.alloc(14); // no comment, no attributes, then where the file starts
    tail.writeUInt32LE(offset, 10);
    index.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), head, tail, path);
    yield Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), head, path]);
    yield data;
    offset += 30 + path.length + data.length;
  }
  const list = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.write("PK\x05\x06", "latin1");
  end.writeUInt16LE(index.length / 4, 8);
  end.writeUInt16LE(index.length / 4, 10);
  end.writeUInt32LE(list.length, 12);
  end.writeUInt32LE(offset, 16);
  yield Buffer.concat([list, end]);
}

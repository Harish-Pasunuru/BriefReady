const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function decodeEntitiesOnce(text) {
  return text.replace(
    /&(?:#(?:x([0-9a-f]+)|([0-9]+))|([a-z]+));/gi,
    (entity, hex, decimal, named) => {
      if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
      if (decimal) return String.fromCodePoint(Number.parseInt(decimal, 10));
      return NAMED_ENTITIES[named.toLowerCase()] ?? entity;
    },
  );
}

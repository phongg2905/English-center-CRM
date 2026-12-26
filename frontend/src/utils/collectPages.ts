export async function collectPages<T>(
  fetchPage: (page: number) => Promise<{ items: T[]; totalPages: number }>,
  current = () => true
) {
  const first = await fetchPage(1);
  const items = [...first.items];
  for (let page = 2; page <= first.totalPages && current(); page++) {
    items.push(...(await fetchPage(page)).items);
  }
  return items;
}

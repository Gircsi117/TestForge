import type { SortOptions } from "../types/task.type";

// A helyes sorrend az elemek index szerinti sorrendje. Az index értéke nem feltétlenül a pozíció (a régebben
// mentett feladatoknál 1-től indul), ezért mindig a sorrendet hasonlítjuk össze, nem a nyers értéket.

// Az egyes pozíciókon várt elem indexe
export const expectedSortOrder = (solution: SortOptions) =>
  [...solution].sort((a, b) => a.index - b.index).map((item) => item.index);

// Jó helyen van-e a válasz adott pozícióján álló elem
export const isSortItemCorrect = (answer: SortOptions, solution: SortOptions, position: number) =>
  answer[position]?.index === expectedSortOrder(solution)[position];

// A teljes válasz helyes-e
export const isSortAnswerCorrect = (answer: SortOptions, solution: SortOptions) => {
  const expected = expectedSortOrder(solution);
  return (
    answer.length === expected.length && answer.every((item, i) => item.index === expected[i])
  );
};

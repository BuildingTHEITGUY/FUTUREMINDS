// Unbiased permutation. Sorting with a random comparator is not one:
// some orders come up more often than others, so a choice can stick
// near the top of the list.
export function shuffle(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(Math.random() * (index + 1));
        const held = copy[index];
        copy[index] = copy[swap];
        copy[swap] = held;
    }
    return copy;
}

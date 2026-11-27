import { CardRank, CardSuit, PlayingCard } from "@/lib/casinoEngine";

export const BLACKJACK_CARD_SUITS: readonly CardSuit[] = ["S", "H", "D", "C"];
const RANKS: readonly CardRank[] = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];

export function buildShoe(decks = 4): PlayingCard[] {
  const shoe: PlayingCard[] = [];
  for (let d = 0; d < decks; d++) {
    for (const suit of BLACKJACK_CARD_SUITS) {
      for (const rank of RANKS) {
        shoe.push({ rank, suit });
      }
    }
  }
  return shoe;
}

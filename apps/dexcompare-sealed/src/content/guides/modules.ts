// Each guide's body module, by slug: what /[region]/guides/[slug] renders. Kept apart from the registry (index.ts), which the
// sitemap imports and which must stay free of React and the database.
import type { GuideSlug } from "./index";
import type { GuideModule } from "./kit";
import { retailerModule } from "./retailer-kit";
import * as areBoxesWorthIt from "./are-pokemon-booster-boxes-worth-it";
import * as boxVsEtbVsBundle from "./booster-box-vs-etb-vs-booster-bundle";
import * as howManyPacks from "./how-many-packs-in-pokemon-products";
import * as preorder from "./how-to-preorder-pokemon-tcg";
import * as explained from "./pokemon-sealed-products-explained";
import * as msrp from "./pokemon-tcg-msrp";
import * as etb from "./whats-in-a-pokemon-elite-trainer-box";
import * as pcEtb from "./pokemon-center-etb-vs-elite-trainer-box";
import * as cheapest from "./cheapest-way-to-buy-pokemon-packs";
import * as whereToBuy from "./where-to-buy-pokemon-cards-online";
import * as resealed from "./how-to-avoid-resealed-pokemon-products";
import { afterChristmas, boxingDay } from "./boxing-day-sales";
import * as blackFriday from "./pokemon-black-friday-2026";
import * as buildBattle from "./pokemon-build-and-battle-box";
import * as whereToBuyAu from "./where-to-buy-pokemon-cards-australia";
import * as megaEvolution from "./pokemon-mega-evolution-sealed-price-guide";
import * as chaosVsPerfect from "./pokemon-chaos-rising-vs-perfect-order";
import * as boxVsEtbValue from "./pokemon-booster-box-vs-etb-value";
import * as grading from "./is-pokemon-card-grading-worth-it";
import * as checkValue from "./how-to-check-pokemon-card-value";
import * as ebayVsAuStores from "./ebay-vs-australian-stores-pokemon-fees";
import * as marketWrap from "./pokemon-tcg-market-wrap";
import * as raritySymbols from "./pokemon-card-rarity-symbols";
import * as fakeCards from "./how-to-spot-fake-pokemon-cards";
import * as cardCondition from "./pokemon-card-condition-guide";
import * as december2026 from "./pokemon-sealed-prices-december-2026";
import * as jensenHuang from "./jensen-huang-nvidia-pokemon-card-prices";
import * as datesIn2027 from "./pokemon-tcg-2027-release-dates";
import * as yearInSets from "./pokemon-tcg-2026-in-sets";
import * as cheapestBox from "./cheapest-pokemon-booster-box";
import * as boxPriceAu from "./pokemon-booster-box-price-australia";
import * as deltaReignBox from "./delta-reign-booster-box-price";
import * as phantasmalFlamesBox from "./phantasmal-flames-booster-box-price";
import * as destinedRivalsBox from "./destined-rivals-booster-box-price";
import * as blackBoltBox from "./black-bolt-booster-box-price";
import * as astralBox from "./astral-radiance-booster-box-price";
import * as brilliantBox from "./brilliant-stars-booster-box-price";
import * as lostOriginBox from "./lost-origin-booster-box-price";
import * as temporalBox from "./temporal-forces-booster-box-price";
import * as twilightBox from "./twilight-masquerade-booster-box-price";
import * as surgingBox from "./surging-sparks-booster-box-price";
import * as pitchBlackBox from "./pitch-black-booster-box-price";
import * as journeyBox from "./journey-together-booster-box-price";
import * as paradoxBox from "./paradox-rift-booster-box-price";
import * as deltaReignChase from "./delta-reign-chase-cards";
import * as deltaReignList from "./delta-reign-card-list";
import * as deltaReignBoxVsEtb from "./delta-reign-booster-box-vs-etb";
import * as deltaReignEtb from "./delta-reign-elite-trainer-box";
import * as pitchBlackChase from "./pitch-black-chase-cards";
import * as bestEtbAu from "./best-pokemon-elite-trainer-boxes-australia";
import * as giftAu from "./pokemon-tcg-gift-guide-australia";
import * as giftXmas from "./pokemon-tcg-christmas-gift-guide";
import * as stockingStuffers from "./pokemon-tcg-stocking-stuffers";
import * as beginners from "./best-pokemon-tcg-product-for-beginners";
import * as g_flowing_fists_mega_lucario_z from "./flowing-fists-mega-lucario-z";
import * as g_flowing_fists_vs_delta_reign from "./flowing-fists-vs-delta-reign";
import * as g_pokemon_case_vs_booster_boxes from "./pokemon-case-vs-booster-boxes";
import * as g_flowing_fists_booster_box_vs_etb from "./flowing-fists-booster-box-vs-etb";
import * as g_flowing_fists_card_gallery from "./flowing-fists-card-gallery";
import * as g_pokemon_valentines_box from "./pokemon-valentines-box-where-to-buy";
import * as g_pokemon_day_2027_collection from "./pokemon-day-2027-collection";
import * as g_30th_celebration_chase_cards from "./30th-celebration-chase-cards";
import * as g_30th_celebration_price_per_pack from "./30th-celebration-price-per-pack";
import * as g_chaos_rising_chase_cards from "./chaos-rising-chase-cards";
import * as g_perfect_order_chase_cards from "./perfect-order-chase-cards";
import * as g_ascended_heroes_chase_cards from "./ascended-heroes-chase-cards";
import * as g_phantasmal_flames_chase_cards from "./phantasmal-flames-chase-cards";
import * as g_mega_evolution_chase_cards from "./mega-evolution-chase-cards";
import * as g_pokemon_legendary_stadium_cards from "./pokemon-legendary-stadium-cards";
import * as g_every_mega_evolution_pokemon_ex from "./every-mega-evolution-pokemon-ex";
import * as upcDayNight from "./30th-celebration-ultra-premium-collection-day-vs-night";
import * as upcCompared from "./pokemon-ultra-premium-collections-compared";
import * as chaosRisingBox from "./chaos-rising-booster-box-price";
import * as perfectOrderBox from "./perfect-order-booster-box-price";
import * as cel30Triple from "./will-30th-celebration-etb-triple";
import * as bestBoxes from "./best-pokemon-booster-boxes-to-buy";
import * as bestEtbs from "./best-pokemon-elite-trainer-boxes-to-buy";

export const GUIDE_MODULES: Record<GuideSlug, GuideModule> = {
  "how-many-packs-in-pokemon-products": howManyPacks,
  "booster-box-vs-etb-vs-booster-bundle": boxVsEtbVsBundle,
  "are-pokemon-booster-boxes-worth-it": areBoxesWorthIt,
  "pokemon-sealed-products-explained": explained,
  "pokemon-tcg-msrp": msrp,
  "how-to-preorder-pokemon-tcg": preorder,
  "whats-in-a-pokemon-elite-trainer-box": etb,
  "pokemon-center-etb-vs-elite-trainer-box": pcEtb,
  "cheapest-way-to-buy-pokemon-packs": cheapest,
  "where-to-buy-pokemon-cards-online": whereToBuy,
  "how-to-avoid-resealed-pokemon-products": resealed,
  "pokemon-black-friday-2026": blackFriday,
  "pokemon-boxing-day-sales-2026": boxingDay,
  "pokemon-after-christmas-sales-2026": afterChristmas,
  "pokemon-build-and-battle-box": buildBattle,
  "where-to-buy-pokemon-cards-australia": whereToBuyAu,
  "pokemon-mega-evolution-sealed-price-guide": megaEvolution,
  "pokemon-chaos-rising-vs-perfect-order": chaosVsPerfect,
  "pokemon-booster-box-vs-etb-value": boxVsEtbValue,
  "is-pokemon-card-grading-worth-it": grading,
  "how-to-check-pokemon-card-value": checkValue,
  "ebay-vs-australian-stores-pokemon-fees": ebayVsAuStores,
  "pokemon-tcg-market-wrap": marketWrap,
  "pokemon-tcg-2027-release-dates": datesIn2027,
  "pokemon-tcg-2026-in-sets": yearInSets,
  "cheapest-pokemon-booster-box": cheapestBox,
  "pokemon-booster-box-price-australia": boxPriceAu,
  "delta-reign-booster-box-price": deltaReignBox,
  "phantasmal-flames-booster-box-price": phantasmalFlamesBox,
  "destined-rivals-booster-box-price": destinedRivalsBox,
  "black-bolt-booster-box-price": blackBoltBox,
  "astral-radiance-booster-box-price": astralBox,
  "brilliant-stars-booster-box-price": brilliantBox,
  "lost-origin-booster-box-price": lostOriginBox,
  "temporal-forces-booster-box-price": temporalBox,
  "twilight-masquerade-booster-box-price": twilightBox,
  "surging-sparks-booster-box-price": surgingBox,
  "pitch-black-booster-box-price": pitchBlackBox,
  "journey-together-booster-box-price": journeyBox,
  "30th-celebration-ultra-premium-collection-day-vs-night": upcDayNight,
  "pokemon-ultra-premium-collections-compared": upcCompared,
  "chaos-rising-booster-box-price": chaosRisingBox,
  "perfect-order-booster-box-price": perfectOrderBox,
  "paradox-rift-booster-box-price": paradoxBox,
  "delta-reign-chase-cards": deltaReignChase,
  "delta-reign-card-list": deltaReignList,
  "delta-reign-booster-box-vs-etb": deltaReignBoxVsEtb,
  "delta-reign-elite-trainer-box": deltaReignEtb,
  "pitch-black-chase-cards": pitchBlackChase,
  "best-pokemon-elite-trainer-boxes-australia": bestEtbAu,
  "pokemon-tcg-gift-guide-australia": giftAu,
  "pokemon-tcg-christmas-gift-guide": giftXmas,
  "pokemon-tcg-stocking-stuffers": stockingStuffers,
  "best-pokemon-tcg-product-for-beginners": beginners,
  "flowing-fists-mega-lucario-z": g_flowing_fists_mega_lucario_z,
  "flowing-fists-vs-delta-reign": g_flowing_fists_vs_delta_reign,
  "pokemon-case-vs-booster-boxes": g_pokemon_case_vs_booster_boxes,
  "flowing-fists-booster-box-vs-etb": g_flowing_fists_booster_box_vs_etb,
  "flowing-fists-card-gallery": g_flowing_fists_card_gallery,
  "pokemon-valentines-box-where-to-buy": g_pokemon_valentines_box,
  "pokemon-day-2027-collection": g_pokemon_day_2027_collection,
  "30th-celebration-chase-cards": g_30th_celebration_chase_cards,
  "30th-celebration-price-per-pack": g_30th_celebration_price_per_pack,
  "chaos-rising-chase-cards": g_chaos_rising_chase_cards,
  "perfect-order-chase-cards": g_perfect_order_chase_cards,
  "ascended-heroes-chase-cards": g_ascended_heroes_chase_cards,
  "phantasmal-flames-chase-cards": g_phantasmal_flames_chase_cards,
  "mega-evolution-chase-cards": g_mega_evolution_chase_cards,
  "pokemon-legendary-stadium-cards": g_pokemon_legendary_stadium_cards,
  "every-mega-evolution-pokemon-ex": g_every_mega_evolution_pokemon_ex,
  "jensen-huang-nvidia-pokemon-card-prices": jensenHuang,
  "pokemon-card-rarity-symbols": raritySymbols,
  "how-to-spot-fake-pokemon-cards": fakeCards,
  "pokemon-card-condition-guide": cardCondition,
  "pokemon-sealed-prices-december-2026": december2026,
  "will-30th-celebration-etb-triple": cel30Triple,
  "best-pokemon-booster-boxes-to-buy": bestBoxes,
  "best-pokemon-elite-trainer-boxes-to-buy": bestEtbs,
  "pokemon-cards-at-target": retailerModule("pokemon-cards-at-target"),
  "pokemon-cards-at-walmart": retailerModule("pokemon-cards-at-walmart"),
  "pokemon-cards-at-best-buy": retailerModule("pokemon-cards-at-best-buy"),
  "pokemon-cards-at-gamestop": retailerModule("pokemon-cards-at-gamestop"),
  "pokemon-cards-at-costco-and-sams-club": retailerModule("pokemon-cards-at-costco-and-sams-club"),
  "how-to-buy-from-pokemon-center": retailerModule("how-to-buy-from-pokemon-center"),
  "pokemon-cards-at-smyths": retailerModule("pokemon-cards-at-smyths"),
  "pokemon-cards-at-argos": retailerModule("pokemon-cards-at-argos"),
  "pokemon-cards-amazon-uk-invitations": retailerModule("pokemon-cards-amazon-uk-invitations"),
};

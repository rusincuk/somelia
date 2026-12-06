/**
 * =============================================================================
 * SOMELIA — Рушій підбору ідеальної гастрономічної пари (Pairing Engine)
 * Забезпечує каталог крафтових сирів і вин, розрахунок Match Score та Обране
 * =============================================================================
 */
(function initSomeliaPairingEngine() {
  'use strict';

  const STORAGE_KEY = 'somelia_saved_pairs';

  const CHEESES = [
    {
      id: 'hutsul',
      name: 'Гуцульський овечий',
      region: 'Карпати',
      milk: 'Овече',
      aging: 'Витриманий 18 міс.',
      intensity: 4.3,
      flavors: ['Горіховий', 'Пряний', 'Землистий'],
      tier: '590',
      image: 'assets/images/cheese_hutsul.png',
      desc: 'Твердий овечий сир з гірських полонин із виразними горіхово-пряними нотами.',
      url: 'product-card.html'
    },
    {
      id: 'poltava',
      name: 'Полтавський ніжний',
      region: 'Полтавщина',
      milk: 'Козяче',
      aging: 'Молодий',
      intensity: 2.0,
      flavors: ['Вершковий', 'Фруктовий', 'Мінеральний'],
      tier: '350',
      image: 'assets/images/cheese_poltava.png',
      desc: 'Делікатний козячий сир із вершковою текстурою та легкими квітковими акцентами.',
      url: 'cheese-catalog.html'
    },
    {
      id: 'zakarpattya',
      name: 'Закарпатський напівтвердий',
      region: 'Закарпаття',
      milk: "Коров'яче",
      aging: 'Витриманий 6 міс.',
      intensity: 3.2,
      flavors: ['Вершковий', 'Горіховий', 'Фруктовий'],
      tier: '590',
      image: 'assets/images/cheese_zakarpattya.png',
      desc: 'Маслянистий напівтвердий сир з ароматом альпійських трав і солодкуватим післясмаком.',
      url: 'cheese-catalog.html'
    },
    {
      id: 'brie',
      name: 'Брі крафтовий',
      region: 'Полтавщина',
      milk: "Коров'яче",
      aging: "М'який з білою пліснявою",
      intensity: 2.5,
      flavors: ['Вершковий', 'Землистий', 'Фруктовий'],
      tier: '350',
      image: 'assets/images/card_brie_chardonnay.jpg',
      desc: 'Ніжна вершкова серединка під оксамитовою скоринкою з легким грибним тоном.',
      url: 'cheese-catalog.html'
    },
    {
      id: 'parmesan',
      name: 'Карпатський Гранд Резерв',
      region: 'Карпати',
      milk: "Коров'яче",
      aging: 'Довго витриманий 24 міс.',
      intensity: 4.7,
      flavors: ['Горіховий', 'Пряний', 'Мінеральний'],
      tier: '890',
      image: 'assets/images/card_parmesan_sauvignon.jpg',
      desc: 'Кристалічна текстура, насичений смак смаженого фундука та солона мінеральність.',
      url: 'product-card.html'
    },
    {
      id: 'blue',
      name: 'Полонинський блакитний',
      region: 'Закарпаття',
      milk: 'Овече',
      aging: 'Витриманий 12 міс.',
      intensity: 4.8,
      flavors: ['Пряний', 'Землистий', 'Вершковий'],
      tier: '890',
      image: 'assets/images/card_blue_cabernet.jpg',
      desc: 'Пікантний крафтовий сир із благородною блакитною пліснявою та глибоким характером.',
      url: 'cheese-catalog.html'
    }
  ];

  const WINES = [
    {
      id: 'odeskyi-chornyi',
      name: 'Одеський Чорний 2021',
      region: 'Одещина',
      style: 'Червоне сухе',
      vintage: '2021',
      intensity: 4.5,
      flavors: ['Пряний', 'Горіховий', 'Землистий'],
      image: 'assets/images/pairing_3.png',
      desc: "Придунав'я • Червоне сухе • Чорнослив, темний шоколад, благородний дуб.",
      url: 'wine-catalog.html'
    },
    {
      id: 'telti-kuruk',
      name: 'Тельті-Курук Резерв',
      region: 'Одещина',
      style: 'Біле сухе',
      vintage: '2022',
      intensity: 2.1,
      flavors: ['Фруктовий', 'Мінеральний', 'Вершковий'],
      image: 'assets/images/pairing_1.png',
      desc: 'Одещина • Біле сухе • Айва, біла акація, хрустка цитрусова мінеральність.',
      url: 'wine-catalog.html'
    },
    {
      id: 'riesling-amber',
      name: 'Рислінг Бессарабський Амбер',
      region: 'Одещина',
      style: 'Оранж / Амбер',
      vintage: '2022',
      intensity: 3.4,
      flavors: ['Горіховий', 'Фруктовий', 'Пряний'],
      image: 'assets/images/pairing_2.png',
      desc: 'Бессарабія • Оранж / Амбер • Сухофрукти, курага, волоський горіх, апельсинова цедра.',
      url: 'wine-catalog.html'
    },
    {
      id: 'chardonnay-reserve',
      name: 'Шардоне Карпатський Резерв',
      region: 'Закарпаття',
      style: 'Біле витримане',
      vintage: '2022',
      intensity: 3.0,
      flavors: ['Вершковий', 'Фруктовий', 'Горіховий'],
      image: 'assets/images/pair_brie_chardonnay.jpg',
      desc: 'Закарпаття • Біле витримане • Печене яблуко, вершкове масло, легка ваніль дуба.',
      url: 'wine-catalog.html'
    },
    {
      id: 'sauvignon-mineral',
      name: 'Совіньйон Блан Мінеральний',
      region: 'Одещина',
      style: 'Біле сухе',
      vintage: '2023',
      intensity: 2.6,
      flavors: ['Мінеральний', 'Фруктовий', 'Пряний'],
      image: 'assets/images/wine_glass_amber.png',
      desc: 'Одещина • Біле сухе • Аґрус, лайм, свіжі трави та дзвінка кислотність.',
      url: 'wine-catalog.html'
    },
    {
      id: 'cabernet-grand',
      name: 'Каберне Совіньйон Гранд',
      region: 'Закарпаття',
      style: 'Червоне витримане',
      vintage: '2020',
      intensity: 4.8,
      flavors: ['Пряний', 'Землистий', 'Горіховий'],
      image: 'assets/images/wine_bottles_row.png',
      desc: 'Закарпаття • Червоне витримане • Чорна смородина, чорний перець, тютюн і оксамитові таніни.',
      url: 'wine-catalog.html'
    }
  ];

  function findCheese(id) {
    return CHEESES.find(function (c) { return c.id === id; }) || CHEESES[0];
  }

  function findWine(id) {
    return WINES.find(function (w) { return w.id === id; }) || WINES[0];
  }

  function intersectCount(listA, listB) {
    if (!Array.isArray(listA) || !Array.isArray(listB)) return 0;
    const setB = new Set(listB);
    return listA.filter(function (item) { return setB.has(item); }).length;
  }

  function buildPairCopy(cheese, wine, regions, scores) {
    const sharedFlavors = cheese.flavors.filter(function (f) {
      return wine.flavors.indexOf(f) !== -1;
    });

    const flavorHighlight = sharedFlavors.length
      ? sharedFlavors.slice(0, 2).join(' та ').toLowerCase()
      : (cheese.flavors[0] + ' і ' + wine.flavors[0]).toLowerCase();

    const styleLower = wine.style.toLowerCase();
    const isRed = styleLower.indexOf('червоне') !== -1;
    const isWhite = styleLower.indexOf('біле') !== -1;

    const summary = isRed
      ? 'Танінна глибина «' + wine.name + '» бездоганно врівноважує насичений характер сиру «' + cheese.name + '», підкреслюючи ' + flavorHighlight + ' ноти.'
      : isWhite
        ? 'Освіжаюча кислотність «' + wine.name + '» чисто розкриває кремову делікатність сиру «' + cheese.name + '», посилюючи ' + flavorHighlight + ' відтінки.'
        : 'Оксамитова структура «' + wine.name + '» гармонійно переплітається з текстурою сиру «' + cheese.name + '», створюючи об’ємний ' + flavorHighlight + ' букет.';

    const tasteText = 'Спільні ' + flavorHighlight + ' акценти об’єднують ' + cheese.name.toLowerCase() + ' та ' + styleLower + ' вино, формуючи чистий і довгий післясмак.';

    const textureGap = Math.abs(cheese.intensity - wine.intensity);
    const textureText = textureGap <= 0.6
      ? 'Ідеальний паритет щільності (' + cheese.aging.toLowerCase() + ' та вінтаж ' + wine.vintage + '): жоден компонент не перекриває інший.'
      : 'Контраст текстур працює на баланс: кислотність і структура вина освіжають піднебіння після кожного шматочка сиру.';

    const sameRegion = cheese.region === wine.region;
    const regionSelected = Array.isArray(regions) && regions.length && regions.indexOf('any') === -1
      ? regions.join(', ')
      : '';
    const terroirText = sameRegion
      ? 'Обидва продукти походять із регіону ' + cheese.region + ' — класичне правило локального терруару спрацювало на максимумі.'
      : 'Діалог українських терруарів: ' + cheese.region + ' та ' + wine.region + ' доповнюють одне одного' + (regionSelected ? ' з урахуванням вашого запиту (' + regionSelected + ').' : ' у єдиній гастрономічній парі.');

    return {
      summary: summary,
      breakdown: {
        taste: { label: '50% Баланс смаку', pct: scores.tastePct, text: tasteText },
        texture: { label: '30% Текстура', pct: scores.texturePct, text: textureText },
        terroir: { label: '20% Терруар', pct: scores.terroirPct, text: terroirText }
      }
    };
  }

  function scorePair(cheese, wine, options) {
    const userFlavors = Array.isArray(options.flavors) ? options.flavors : [];
    const userIntensity = Number.isFinite(parseFloat(options.intensity)) ? parseFloat(options.intensity) : 3.5;
    const userRegions = Array.isArray(options.regions) && options.regions.length ? options.regions : ['any'];

    const combinedFlavorSet = Array.from(new Set(cheese.flavors.concat(wine.flavors)));
    const userMatch = userFlavors.length
      ? intersectCount(userFlavors, combinedFlavorSet) / Math.min(3, userFlavors.length)
      : 0.7;
    const synergy = intersectCount(cheese.flavors, wine.flavors) / 3;
    const tasteRaw = 34 + (userMatch * 10) + (synergy * 6);

    const avgIntensity = (cheese.intensity + wine.intensity) / 2;
    const userDiff = Math.abs(avgIntensity - userIntensity);
    const pairDiff = Math.abs(cheese.intensity - wine.intensity);
    const textureRaw = 30 - (userDiff * 3.1) - (pairDiff * 1.4);

    const hasAnyRegion = userRegions.indexOf('any') !== -1;
    let terroirRaw = 15.5;
    if (hasAnyRegion) {
      terroirRaw = cheese.region === wine.region ? 19.5 : 18.0;
    } else {
      const cheeseHit = userRegions.indexOf(cheese.region) !== -1;
      const wineHit = userRegions.indexOf(wine.region) !== -1;
      if (cheeseHit && wineHit) terroirRaw = 20;
      else if (cheeseHit || wineHit) terroirRaw = 18.2;
      else terroirRaw = 13.5;
    }

    const tasteScore = Math.min(50, Math.max(33, tasteRaw));
    const textureScore = Math.min(30, Math.max(19, textureRaw));
    const terroirScore = Math.min(20, Math.max(13, terroirRaw));

    const total = Math.min(99, Math.max(79, Math.round(tasteScore + textureScore + terroirScore)));
    const tastePct = Math.min(99, Math.max(74, Math.round((tasteScore / 50) * 100)));
    const texturePct = Math.min(99, Math.max(72, Math.round((textureScore / 30) * 100)));
    const terroirPct = Math.min(99, Math.max(70, Math.round((terroirScore / 20) * 100)));

    const copy = buildPairCopy(cheese, wine, userRegions, {
      tastePct: tastePct,
      texturePct: texturePct,
      terroirPct: terroirPct
    });

    return {
      cheese: cheese,
      wine: wine,
      score: total,
      summary: copy.summary,
      breakdown: copy.breakdown
    };
  }

  function calculatePairing(options) {
    const opts = options || {};
    const mode = opts.mode || 'free';

    let candidateCheeses = CHEESES;
    let candidateWines = WINES;

    if (mode === 'cheese') {
      candidateCheeses = [findCheese(opts.selectedCheeseId)];
    } else if (mode === 'wine') {
      candidateWines = [findWine(opts.selectedWineId)];
    }

    const ranked = [];
    candidateCheeses.forEach(function (cheese) {
      candidateWines.forEach(function (wine) {
        ranked.push(scorePair(cheese, wine, opts));
      });
    });

    ranked.sort(function (a, b) {
      return b.score - a.score;
    });

    return {
      best: ranked[0],
      alternatives: ranked.slice(1, 3)
    };
  }

  function getPairByIds(cheeseId, wineId, customScore) {
    const cheese = findCheese(cheeseId);
    const wine = findWine(wineId);
    const pair = scorePair(cheese, wine, {
      flavors: cheese.flavors,
      intensity: (cheese.intensity + wine.intensity) / 2,
      regions: ['any']
    });

    const parsedScore = parseInt(customScore, 10);
    if (Number.isInteger(parsedScore) && parsedScore >= 60 && parsedScore <= 100) {
      pair.score = parsedScore;
    }
    return pair;
  }

  function buildResultUrl(pairResult) {
    if (!pairResult || !pairResult.cheese || !pairResult.wine) {
      return 'pairing-result.html';
    }
    const params = new URLSearchParams({
      cheese: pairResult.cheese.id,
      wine: pairResult.wine.id,
      score: String(pairResult.score || 96)
    });
    return 'pairing-result.html?' + params.toString();
  }

  function getSavedPairs() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function writeSavedPairs(list) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (err) {
      return false;
    }
  }

  function isPairSaved(cheeseId, wineId) {
    return getSavedPairs().some(function (item) {
      return item.cheeseId === cheeseId && item.wineId === wineId;
    });
  }

  function savePairToFavorites(pairResult) {
    if (!pairResult || !pairResult.cheese || !pairResult.wine) return false;
    const list = getSavedPairs();
    const exists = list.some(function (item) {
      return item.cheeseId === pairResult.cheese.id && item.wineId === pairResult.wine.id;
    });
    if (exists) return true;

    list.unshift({
      cheeseId: pairResult.cheese.id,
      wineId: pairResult.wine.id,
      cheeseName: pairResult.cheese.name,
      wineName: pairResult.wine.name,
      cheeseMeta: pairResult.cheese.aging,
      wineStyle: pairResult.wine.style,
      image: pairResult.cheese.image,
      score: pairResult.score,
      desc: pairResult.summary,
      url: buildResultUrl(pairResult)
    });

    return writeSavedPairs(list);
  }

  function removeSavedPair(cheeseId, wineId) {
    const filtered = getSavedPairs().filter(function (item) {
      return !(item.cheeseId === cheeseId && item.wineId === wineId);
    });
    return writeSavedPairs(filtered);
  }

  window.SomeliaPairingEngine = {
    CHEESES: CHEESES,
    WINES: WINES,
    calculatePairing: calculatePairing,
    getPairByIds: getPairByIds,
    buildResultUrl: buildResultUrl,
    getSavedPairs: getSavedPairs,
    isPairSaved: isPairSaved,
    savePairToFavorites: savePairToFavorites,
    removeSavedPair: removeSavedPair
  };
})();

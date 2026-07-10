const ASPECT_TYPES = {
    FUNDAMENTAL: ['太阴', '太阳', '太初', '太始', '太素'],
    ELEMENTAL: ['金', '木', '水', '火', '土'],
    ETHICAL: ['仁', '义', '礼', '智', '信'],
    SUPERNATURAL: ['诡阴', '诡序', '诡形', '诡心', '诡命', '诡空', '诡源', '无'],
    RESOURCE: ['银钱', '清灵', '浊煞', '功德', '香火愿力'],
    ACTION: ['劳作', '研读', '入梦', '探索', '交谈', '仪式', '炼制', '修炼'],
    STATUS: ['污染', '困惑', '恐惧', '灵感', '感召', '防御', '攻击', '净化']
};

const ASPECT_COUNTERS = {
    '太阴': '太阳',
    '太阳': '太阴',
    '太初': '太始',
    '太始': '太初',
    '太素': '太初',
    '金': '火',
    '木': '金',
    '水': '火',
    '火': '水',
    '土': '木',
    '诡阴': '太阳',
    '诡序': '太始',
    '诡形': '太素',
    '诡心': '慧心',
    '诡命': '太初',
    '诡空': '太素',
    '诡源': '无'
};

class AspectSystem {
    constructor() {
        this.aspectTypes = ASPECT_TYPES;
        this.aspectCounters = ASPECT_COUNTERS;
    }

    checkAspectMatch(cards, requiredAspects) {
        const totalAspects = this.sumAspects(cards);
        for (const [name, minValue] of Object.entries(requiredAspects)) {
            if (totalAspects[name] < minValue) {
                return {
                    success: false,
                    missing: { name, needed: minValue, has: totalAspects[name] },
                    totalAspects
                };
            }
        }
        return { success: true, totalAspects, excess: this.calculateExcess(totalAspects, requiredAspects) };
    }

    sumAspects(cards) {
        const result = {};
        cards.forEach(card => {
            card.aspects.forEach(aspect => {
                if (!result[aspect.name]) {
                    result[aspect.name] = 0;
                }
                result[aspect.name] += aspect.value;
            });
        });
        return result;
    }

    calculateExcess(totalAspects, requiredAspects) {
        const excess = {};
        for (const [name, value] of Object.entries(totalAspects)) {
            const required = requiredAspects[name] || 0;
            if (value > required) {
                excess[name] = value - required;
            }
        }
        return excess;
    }

    checkCounter(aspectName1, aspectName2) {
        return this.aspectCounters[aspectName1] === aspectName2;
    }

    calculateCounterDamage(attackAspect, defenseAspect, attackValue) {
        if (this.checkCounter(attackAspect, defenseAspect)) {
            return attackValue * 2;
        }
        if (this.checkCounter(defenseAspect, attackAspect)) {
            return Math.floor(attackValue / 2);
        }
        return attackValue;
    }

    isSupernaturalAspect(aspectName) {
        return this.aspectTypes.SUPERNATURAL.includes(aspectName);
    }

    isFundamentalAspect(aspectName) {
        return this.aspectTypes.FUNDAMENTAL.includes(aspectName);
    }

    getAspectCategory(aspectName) {
        for (const [category, aspects] of Object.entries(this.aspectTypes)) {
            if (aspects.includes(aspectName)) {
                return category.toLowerCase();
            }
        }
        return 'unknown';
    }

    mergeCards(cards) {
        if (cards.length < 3) return { success: false, reason: '需要至少3张相同卡牌' };
        
        const firstCard = cards[0];
        for (let i = 1; i < cards.length; i++) {
            if (!firstCard.canStackWith(cards[i])) {
                return { success: false, reason: '卡牌无法堆叠' };
            }
        }

        const mergedId = this.getMergedCardId(firstCard.id);
        if (!mergedId) {
            return { success: false, reason: '该卡牌无法融合' };
        }

        const mergedCard = this.createMergedCard(firstCard, mergedId);
        return { success: true, mergedCard, consumedCards: cards };
    }

    getMergedCardId(baseId) {
        const mergeRules = {
            'effect_confusion': 'effect_confusion_deep',
            'effect_confusion_deep': 'effect_madness',
            'effect_fear': 'effect_terror',
            'effect_terror': 'effect_insanity',
            'effect_inspiration': 'effect_insight',
            'effect_insight': 'effect_enlightenment',
            'resource_qi_clear': 'resource_qi_concentrated',
            'resource_qi_concentrated': 'resource_qi_pure',
            'resource_merit_dust': 'resource_merit_firefly',
            'resource_merit_firefly': 'resource_merit_moon',
            'resource_merit_moon': 'resource_merit_sun',
            'resource_merit_sun': 'resource_merit_infinite'
        };
        return mergeRules[baseId] || null;
    }

    createMergedCard(baseCard, mergedId) {
        const mergedAspects = baseCard.aspects.map(a => ({
            name: a.name,
            value: Math.floor(a.value * 1.5)
        }));
        
        return new Card({
            id: mergedId,
            name: this.getMergedCardName(mergedId),
            type: baseCard.type,
            aspects: mergedAspects,
            duration: Math.floor(baseCard.duration * 1.5),
            stackLimit: baseCard.stackLimit,
            status: [...baseCard.status],
            description: baseCard.description + '（融合升华）',
            imageIndex: baseCard.imageIndex
        });
    }

    getMergedCardName(mergedId) {
        const nameMap = {
            'effect_confusion_deep': '迷茫',
            'effect_madness': '疯癫',
            'effect_terror': '惊惧',
            'effect_insanity': '疯狂',
            'effect_insight': '洞见',
            'effect_enlightenment': '顿悟',
            'resource_qi_concentrated': '清灵·凝露',
            'resource_qi_pure': '清灵·玉液',
            'resource_merit_firefly': '功德·萤火',
            'resource_merit_moon': '功德·皓月',
            'resource_merit_sun': '功德·耀日',
            'resource_merit_infinite': '功德·无量'
        };
        return nameMap[mergedId] || mergedId;
    }

    splitCard(card) {
        const splitRules = {
            'effect_madness': 'effect_confusion_deep',
            'effect_confusion_deep': 'effect_confusion',
            'effect_insanity': 'effect_terror',
            'effect_terror': 'effect_fear',
            'effect_enlightenment': 'effect_insight',
            'effect_insight': 'effect_inspiration',
            'resource_qi_pure': 'resource_qi_concentrated',
            'resource_qi_concentrated': 'resource_qi_clear',
            'resource_merit_infinite': 'resource_merit_sun',
            'resource_merit_sun': 'resource_merit_moon',
            'resource_merit_moon': 'resource_merit_firefly',
            'resource_merit_firefly': 'resource_merit_dust'
        };

        const splitId = splitRules[card.id];
        if (!splitId) {
            return { success: false, reason: '该卡牌无法裂变' };
        }

        const splitCards = [];
        for (let i = 0; i < 3; i++) {
            const splitAspects = card.aspects.map(a => ({
                name: a.name,
                value: Math.ceil(a.value / 3)
            }));
            splitCards.push(new Card({
                id: splitId,
                name: this.getSplitCardName(splitId),
                type: card.type,
                aspects: splitAspects,
                duration: Math.ceil(card.duration / 3),
                stackLimit: card.stackLimit,
                status: [...card.status],
                description: card.description + '（裂变消散）',
                imageIndex: card.imageIndex
            }));
        }

        return { success: true, splitCards, originalCard: card };
    }

    getSplitCardName(splitId) {
        const nameMap = {
            'effect_confusion_deep': '迷茫',
            'effect_confusion': '疑惑',
            'effect_terror': '惊惧',
            'effect_fear': '恐惧',
            'effect_insight': '洞见',
            'effect_inspiration': '灵感',
            'resource_qi_concentrated': '清灵·凝露',
            'resource_qi_clear': '清灵·微光',
            'resource_merit_sun': '功德·耀日',
            'resource_merit_moon': '功德·皓月',
            'resource_merit_firefly': '功德·萤火',
            'resource_merit_dust': '功德·微尘'
        };
        return nameMap[splitId] || splitId;
    }
}
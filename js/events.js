class EventSystem {
    constructor() {
        this.events = [];
        this.eventPool = [];
        this.listeners = [];
        this.lastEventTime = 0;
        this.minEventInterval = 2;
        this.initEventPool();
    }

    initEventPool() {
        this.eventPool = [
            {
                id: 'event_daily_coin',
                name: '街角捡到铜钱',
                level: 'daily',
                weight: 10,
                conditions: [],
                effects: [{ type: 'addCard', cardId: 'resource_money_copper' }],
                description: '你在街角捡到了一枚铜钱。'
            },
            {
                id: 'event_daily_encounter',
                name: '偶遇旧识',
                level: 'daily',
                weight: 8,
                conditions: [],
                effects: [{ type: 'addCard', cardId: 'character_stranger' }],
                description: '你在街上遇到了一位似曾相识的人。'
            },
            {
                id: 'event_news_rumor',
                name: '江湖流言',
                level: 'news',
                weight: 6,
                conditions: [],
                effects: [{ type: 'addCard', cardId: 'effect_rumor' }],
                description: '茶馆里流传着关于城外诡域的传闻。'
            },
            {
                id: 'event_news_discovery',
                name: '古迹传闻',
                level: 'news',
                weight: 5,
                conditions: [],
                effects: [{ type: 'addCard', cardId: 'location_ruins' }],
                description: '有人说在城外发现了一座古老的遗迹。'
            },
            {
                id: 'event_omen_tears',
                name: '神像流泪',
                level: 'omen',
                weight: 3,
                conditions: [],
                effects: [{ type: 'addCard', cardId: 'effect_omen' }],
                description: '你家中供奉的神像竟然流下了泪水。'
            },
            {
                id: 'event_omen_shadow',
                name: '窗外黑影',
                level: 'omen',
                weight: 4,
                conditions: [],
                effects: [{ type: 'addCard', cardId: 'effect_shadow' }],
                description: '深夜，窗外总有黑影闪过，令人不安。'
            },
            {
                id: 'event_calamity_meteor',
                name: '天降流星',
                level: 'calamity',
                weight: 1,
                conditions: [],
                effects: [
                    { type: 'addCard', cardId: 'location_meteor_crater' },
                    { type: 'addContamination', amount: 20 }
                ],
                description: '一颗流星从天而降，砸穿了城南，露出了远古祭坛！'
            },
            {
                id: 'event_calamity_plague',
                name: '瘟疫爆发',
                level: 'calamity',
                weight: 1,
                conditions: [],
                effects: [
                    { type: 'addCard', cardId: 'disease_plague' },
                    { type: 'addContamination', amount: 15 }
                ],
                description: '城中突然爆发瘟疫，人心惶惶。'
            },
            {
                id: 'event_opportunity_blessing',
                name: '贵人相助',
                level: 'daily',
                weight: 5,
                conditions: [{ type: 'lowActivity', threshold: 3 }],
                effects: [
                    { type: 'addCard', cardId: 'resource_money_copper', count: 2 },
                    { type: 'addCard', cardId: 'book_basic' }
                ],
                description: '一位神秘人路过，赠予你一些钱财和一本基础功法。'
            },
            {
                id: 'event_danger_hunter',
                name: '猎人调查',
                level: 'omen',
                weight: 6,
                conditions: [{ type: 'hasForbiddenCard' }],
                effects: [{ type: 'addCard', cardId: 'effect_hunter_warning' }],
                description: '你感觉到有人在暗中调查你...'
            },
            {
                id: 'event_season_winter',
                name: '冬至时节',
                level: 'season',
                weight: 2,
                conditions: [{ type: 'isSeason', season: 'winter' }],
                effects: [
                    { type: 'addCard', cardId: 'effect_yin_boost' },
                    { type: 'addCard', cardId: 'resource_qi_clear' }
                ],
                description: '冬至已至，阴气最盛，正是修炼太阴功法的好时机。'
            },
            {
                id: 'event_season_ghost',
                name: '中元节',
                level: 'season',
                weight: 2,
                conditions: [{ type: 'isSeason', season: 'ghost' }],
                effects: [
                    { type: 'addCard', cardId: 'effect_ghost_open' },
                    { type: 'addContamination', amount: 10 }
                ],
                description: '鬼门大开，阴间的气息弥漫在阳世。'
            }
        ];
    }

    tick(hour) {
        if (hour - this.lastEventTime < this.minEventInterval) return;

        const availableEvents = this.getAvailableEvents();
        if (availableEvents.length === 0) return;

        const weights = availableEvents.map(e => e.weight);
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        
        let random = Math.random() * totalWeight;
        let selectedEvent = null;

        for (let i = 0; i < availableEvents.length; i++) {
            random -= availableEvents[i].weight;
            if (random <= 0) {
                selectedEvent = availableEvents[i];
                break;
            }
        }

        if (selectedEvent && Math.random() < this.getEventChance(selectedEvent.level)) {
            this.triggerEvent(selectedEvent);
            this.lastEventTime = hour;
        }
    }

    getAvailableEvents() {
        return this.eventPool.filter(event => {
            return event.conditions.every(condition => {
                return this.checkCondition(condition);
            });
        });
    }

    checkCondition(condition) {
        switch (condition.type) {
            case 'lowActivity':
                return this.isLowActivity(condition.threshold);
            case 'hasForbiddenCard':
                return this.hasForbiddenCard();
            case 'isSeason':
                return this.isSeason(condition.season);
            case 'hasResource':
                return game.resourceSystem.getResource(condition.resource) >= condition.amount;
            case 'hasCardType':
                return game.cardManager.getCardsByType(condition.type).length > 0;
            default:
                return true;
        }
    }

    isLowActivity(hours) {
        return game.actionSystem.activeActions.length === 0;
    }

    hasForbiddenCard() {
        const forbiddenIds = ['book_forbidden', 'material_bloodstone', 'resource_qi_corrupted'];
        return forbiddenIds.some(id => game.cardManager.countCardsById(id) > 0);
    }

    isSeason(season) {
        const hourIndex = game.timer.currentHourIndex;
        if (season === 'winter') return hourIndex === 11;
        if (season === 'ghost') return hourIndex === 6;
        return false;
    }

    getEventChance(level) {
        const chances = {
            'daily': 0.3,
            'news': 0.2,
            'omen': 0.15,
            'calamity': 0.02,
            'season': 0.5
        };
        return chances[level] || 0.1;
    }

    triggerEvent(event) {
        this.emit('eventTriggered', { event });

        this.showEventNotification(event);

        event.effects.forEach(effect => {
            this.executeEffect(effect);
        });

        this.events.push({
            eventId: event.id,
            triggeredAt: game.timer.elapsedTime,
            hour: game.timer.currentHourName,
            day: game.timer.currentDay
        });
    }

    executeEffect(effect) {
        switch (effect.type) {
            case 'addCard':
                const count = effect.count || 1;
                for (let i = 0; i < count; i++) {
                    game.cardManager.addCard(this.createCardFromId(effect.cardId));
                }
                break;
            case 'removeCard':
                const cards = game.cardManager.getCardsById(effect.cardId);
                if (cards.length > 0) {
                    game.cardManager.removeCard(cards[0].uniqueId);
                }
                break;
            case 'addResource':
                game.resourceSystem.addResource(effect.resource, effect.amount);
                break;
            case 'removeResource':
                game.resourceSystem.removeResource(effect.resource, effect.amount);
                break;
            case 'addContamination':
                game.resourceSystem.addContamination(effect.amount);
                break;
            case 'addExperience':
                game.resourceSystem.addExperience(effect.attribute, effect.amount);
                break;
            case 'triggerAction':
                if (effect.cardIds) {
                    game.actionSystem.startAction(effect.actionId, effect.cardIds);
                }
                break;
        }
    }

    createCardFromId(cardId) {
        const cardTemplates = {
            'resource_money_copper': {
                id: 'resource_money_copper',
                name: '银钱·铜板',
                type: 'resource',
                aspects: [{ name: '银钱', value: 1 }, { name: '凡俗', value: 1 }],
                duration: -1,
                stackLimit: 10
            },
            'character_stranger': {
                id: 'character_stranger',
                name: '神秘路人',
                type: 'character',
                aspects: [{ name: '信任', value: 0 }, { name: '人', value: 1 }],
                duration: 5,
                stackLimit: 1
            },
            'effect_rumor': {
                id: 'effect_rumor',
                name: '流言',
                type: 'effect',
                aspects: [{ name: '信息', value: 1 }],
                duration: 3,
                stackLimit: 5
            },
            'location_ruins': {
                id: 'location_ruins',
                name: '古老遗迹',
                type: 'location',
                aspects: [{ name: '深度', value: 2 }, { name: '太阴', value: 2 }],
                duration: -1,
                stackLimit: 1
            },
            'effect_omen': {
                id: 'effect_omen',
                name: '灵异前兆',
                type: 'effect',
                aspects: [{ name: '警告', value: 1 }],
                duration: 5,
                stackLimit: 3
            },
            'effect_shadow': {
                id: 'effect_shadow',
                name: '黑影窥视',
                type: 'effect',
                aspects: [{ name: '恐惧', value: 1 }, { name: '道心', value: -1 }],
                duration: 3,
                stackLimit: 3
            },
            'location_meteor_crater': {
                id: 'location_meteor_crater',
                name: '陨石坑',
                type: 'location',
                aspects: [{ name: '深度', value: 5 }, { name: '太初', value: 5 }],
                duration: -1,
                stackLimit: 1
            },
            'disease_plague': {
                id: 'disease_plague',
                name: '瘟疫',
                type: 'disease',
                aspects: [{ name: '体魄', value: -2 }, { name: '污染', value: 2 }],
                duration: 7,
                stackLimit: 1
            },
            'book_basic': {
                id: 'book_sanzijing',
                name: '三字经',
                type: 'book',
                aspects: [{ name: '可研读', value: 1 }, { name: '慧心', value: 1 }, { name: '启蒙', value: 1 }],
                duration: -1,
                stackLimit: 1,
                readProgress: 0,
                maxReadProgress: 100
            },
            'effect_hunter_warning': {
                id: 'effect_hunter_warning',
                name: '猎人警告',
                type: 'effect',
                aspects: [{ name: '危险', value: 2 }],
                duration: 3,
                stackLimit: 3
            },
            'effect_yin_boost': {
                id: 'effect_yin_boost',
                name: '阴气加持',
                type: 'effect',
                aspects: [{ name: '太阴', value: 3 }],
                duration: 10,
                stackLimit: 1
            },
            'resource_qi_clear': {
                id: 'resource_qi_clear',
                name: '清灵·微光',
                type: 'resource',
                aspects: [{ name: '清灵', value: 1 }, { name: '太初', value: 1 }],
                duration: -1,
                stackLimit: 20
            },
            'effect_ghost_open': {
                id: 'effect_ghost_open',
                name: '鬼门大开',
                type: 'effect',
                aspects: [{ name: '太阴', value: 5 }, { name: '污染', value: 2 }],
                duration: 5,
                stackLimit: 1
            }
        };

        return cardTemplates[cardId] || {
            id: cardId,
            name: '未知卡牌',
            type: 'effect',
            aspects: [],
            duration: 1
        };
    }

    showEventNotification(event) {
        const notification = document.getElementById('event-notification');
        const title = document.getElementById('event-title');
        const content = document.getElementById('event-content');
        const choices = document.getElementById('event-choices');

        title.textContent = event.name;
        content.textContent = event.description;
        choices.innerHTML = '';

        if (event.choices) {
            event.choices.forEach(choice => {
                const btn = document.createElement('button');
                btn.className = `event-btn ${choice.type === 'danger' ? 'btn-danger' : choice.type === 'secondary' ? 'btn-secondary' : 'btn-primary'}`;
                btn.textContent = choice.text;
                btn.onclick = () => {
                    this.executeEffect(choice.effect);
                    notification.style.display = 'none';
                };
                choices.appendChild(btn);
            });
        } else {
            const btn = document.createElement('button');
            btn.className = 'event-btn btn-primary';
            btn.textContent = '知道了';
            btn.onclick = () => {
                notification.style.display = 'none';
            };
            choices.appendChild(btn);
        }

        notification.style.display = 'block';
    }

    on(event, callback) {
        this.listeners.push({ event, callback });
    }

    off(event, callback) {
        this.listeners = this.listeners.filter(l => !(l.event === event && l.callback === callback));
    }

    emit(event, data) {
        this.listeners.forEach(listener => {
            if (listener.event === event) {
                listener.callback(data);
            }
        });
    }

    addCustomEvent(event) {
        this.eventPool.push(event);
    }

    getEventHistory() {
        return [...this.events];
    }
}
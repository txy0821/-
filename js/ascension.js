class AscensionSystem {
    constructor() {
        this.immortalPaths = {};
        this.godPositions = {};
        this.ghostPaths = {};
        this.endings = {};
        this.currentPath = null;
        this.listeners = [];
        this.initPaths();
        this.initEndings();
    }

    initPaths() {
        this.immortalPaths = {
            'ghost_immortal': {
                id: 'ghost_immortal',
                name: '鬼仙',
                description: '肉身消亡而神魂不灭',
                requirements: [
                    { type: 'hasCard', cardId: 'weapon_soul_protector' },
                    { type: 'hasResource', resource: 'faith', amount: 10 },
                    { type: 'isDead', value: true }
                ],
                effects: [
                    { type: 'transformToSpirit' },
                    { type: 'addCard', cardId: 'effect_ghost_immortal' }
                ],
                ritual: 'ritual_ascend_ghost'
            },
            'human_immortal': {
                id: 'human_immortal',
                name: '人仙',
                description: '肉身成圣，永驻人间',
                requirements: [
                    { type: 'attributeLevel', attribute: '体魄', level: 8 },
                    { type: 'hasDisciple', count: 1 },
                    { type: 'hasResource', resource: 'merit', amount: 50 }
                ],
                effects: [
                    { type: 'addCard', cardId: 'effect_human_immortal' },
                    { type: 'removeResource', resource: 'merit', amount: 50 }
                ],
                ritual: 'ritual_ascend_human'
            },
            'earth_immortal': {
                id: 'earth_immortal',
                name: '地仙',
                description: '开辟洞天，与世隔绝',
                requirements: [
                    { type: 'hasCard', cardId: 'location_blessed_land' },
                    { type: 'hasResource', resource: 'qi', amount: 100 },
                    { type: 'hasAspect', aspect: '太初', value: 5 },
                    { type: 'hasAspect', aspect: '太素', value: 5 }
                ],
                effects: [
                    { type: 'transformLocationToCave' },
                    { type: 'addCard', cardId: 'effect_earth_immortal' }
                ],
                ritual: 'ritual_ascend_earth'
            },
            'heaven_immortal': {
                id: 'heaven_immortal',
                name: '神仙',
                description: '阳神出窍，超脱凡俗',
                requirements: [
                    { type: 'attributeLevel', attribute: '道心', level: 8 },
                    { type: 'hasCard', cardId: 'location_white_jade_capital' },
                    { type: 'isSeason', season: 'celestial' },
                    { type: 'hasDefeatedOpponents', count: 3 }
                ],
                effects: [
                    { type: 'addCard', cardId: 'effect_heaven_immortal' },
                    { type: 'triggerEvent', eventId: 'event_ascension' }
                ],
                ritual: 'ritual_ascend_heaven'
            },
            'celestial_immortal': {
                id: 'celestial_immortal',
                name: '天仙',
                description: '合道归一，与天地同寿',
                requirements: [
                    { type: 'attributeLevel', attribute: '道心', level: 9 },
                    { type: 'hasCard', cardId: 'book_tao_te_ching' },
                    { type: 'hasAspect', aspect: '太初', value: 10 },
                    { type: 'hasDefeatedOpponents', count: 10 },
                    { type: 'hasResource', resource: 'merit', amount: 100 }
                ],
                effects: [
                    { type: 'becomeLaw' },
                    { type: 'triggerEnding', endingId: 'ending_celestial_ascension' }
                ],
                ritual: 'ritual_ascend_celestial'
            }
        };

        this.ghostPaths = {
            'path_ghost_king': {
                id: 'path_ghost_king',
                name: '鬼王',
                description: '统领九幽，号令万鬼',
                requirements: [
                    { type: 'hasContamination', amount: 50 },
                    { type: 'hasAspect', aspect: '诡阴', value: 3 },
                    { type: 'hasCardType', type: 'character', subtype: 'ghost', count: 5 }
                ],
                effects: [
                    { type: 'addCard', cardId: 'effect_ghost_king' },
                    { type: 'addContamination', amount: 20 }
                ]
            },
            'path_ghost_emperor': {
                id: 'path_ghost_emperor',
                name: '鬼帝',
                description: '超越轮回，执掌生死',
                requirements: [
                    { type: 'hasContamination', amount: 80 },
                    { type: 'hasAspect', aspect: '诡阴', value: 5 },
                    { type: 'hasCard', cardId: 'location_nine_hells_core' }
                ],
                effects: [
                    { type: 'addCard', cardId: 'effect_ghost_emperor' },
                    { type: 'triggerEnding', endingId: 'ending_ghost_emperor' }
                ]
            }
        };

        this.godPositions = {
            'god_land': {
                id: 'god_land',
                name: '土地神',
                description: '庇护一方，风调雨顺',
                requirements: [
                    { type: 'hasResource', resource: 'merit', amount: 20 },
                    { type: 'hasCard', cardId: 'location_village' },
                    { type: 'hasFaith', amount: 50 }
                ],
                effects: [
                    { type: 'addCard', cardId: 'effect_land_god' },
                    { type: 'addResource', resource: 'merit', amount: -20 }
                ]
            },
            'god_city': {
                id: 'god_city',
                name: '城隍',
                description: '守护城池，审判亡魂',
                requirements: [
                    { type: 'hasResource', resource: 'merit', amount: 50 },
                    { type: 'hasCard', cardId: 'location_city' },
                    { type: 'hasFaith', amount: 100 }
                ],
                effects: [
                    { type: 'addCard', cardId: 'effect_city_god' },
                    { type: 'addResource', resource: 'merit', amount: -50 }
                ]
            },
            'god_mountain': {
                id: 'god_mountain',
                name: '山神',
                description: '镇守名山，统领精怪',
                requirements: [
                    { type: 'hasResource', resource: 'merit', amount: 80 },
                    { type: 'hasCard', cardId: 'location_mountain' },
                    { type: 'hasFaith', amount: 150 }
                ],
                effects: [
                    { type: 'addCard', cardId: 'effect_mountain_god' },
                    { type: 'addResource', resource: 'merit', amount: -80 }
                ]
            }
        };
    }

    initEndings() {
        this.endings = {
            'ending_celestial_ascension': {
                id: 'ending_celestial_ascension',
                name: '合道飞升',
                type: 'victory',
                description: '你终于突破了最后一层桎梏，与天地法则合一。金光笼罩太虚城，你化作一道虹光直冲云霄，成为了永恒的天仙。',
                conditions: [{ type: 'hasPath', pathId: 'celestial_immortal' }]
            },
            'ending_ghost_emperor': {
                id: 'ending_ghost_emperor',
                name: '九幽之主',
                type: 'victory',
                description: '你放弃了人身，融入了幽冥。在九幽的最深处，你建立了自己的鬼国，万鬼臣服，成为了新一任鬼帝。',
                conditions: [{ type: 'hasPath', pathId: 'path_ghost_emperor' }]
            },
            'ending_dao_ruin': {
                id: 'ending_dao_ruin',
                name: '道陨',
                type: 'defeat',
                description: '修炼反噬，走火入魔。你的道心彻底碎裂，意识消散在天地之间。',
                conditions: [{ type: 'attributeZero', attribute: '道心' }]
            },
            'ending_corrupted': {
                id: 'ending_corrupted',
                name: '诡噬',
                type: 'defeat',
                description: '污染彻底侵蚀了你的灵魂。你变成了一个没有自我意识的诡异，在太虚城中游荡，寻找下一个猎物。',
                conditions: [{ type: 'contaminationMax' }]
            },
            'ending_starvation': {
                id: 'ending_starvation',
                name: '穷死',
                type: 'defeat',
                description: '银钱耗尽，饥寒交迫。你倒在了太虚城的街角，无人问津。',
                conditions: [{ type: 'resourceZero', resource: 'money' }, { type: 'attributeZero', attribute: '体魄' }]
            },
            'ending_forgotten': {
                id: 'ending_forgotten',
                name: '遗忘',
                type: 'defeat',
                description: '里史吞噬了你的存在。所有认识你的人都忘记了你，你的卡牌消失无踪，仿佛你从未存在过。',
                conditions: [{ type: 'hasCard', cardId: 'book_nothingness' }, { type: 'hasContamination', amount: 100 }]
            },
            'ending_mortal': {
                id: 'ending_mortal',
                name: '化凡',
                type: 'neutral',
                description: '你放弃了修仙之路，选择了平凡的生活。道心因缺乏滋养而碎裂，你成为了芸芸众生中的一员。',
                conditions: [{ type: 'lowActivity', hours: 50 }, { type: 'attributeZero', attribute: '道心' }]
            },
            'ending_life_together': {
                id: 'ending_life_together',
                name: '共度余生',
                type: 'neutral',
                description: '你放弃了飞升的机会，选择与心爱的人共度黄昏。你们在夕阳下相视一笑，从此不问仙道。',
                conditions: [{ type: 'hasCard', cardId: 'character_lover' }, { type: 'hasCard', cardId: 'ambition_abandon' }]
            },
            'ending_new_world': {
                id: 'ending_new_world',
                name: '新世奠基',
                type: 'victory',
                description: '你没有追求个人的飞升，而是将所有功德奉献给了大傩。天地革新，所有诡域的种子被清除，一个崭新的时代来临了。',
                conditions: [{ type: 'hasResource', resource: 'merit', amount: 200 }, { type: 'hasCard', cardId: 'faction_dano' }]
            }
        };
    }

    checkAscension() {
        for (const [pathId, path] of Object.entries(this.immortalPaths)) {
            if (this.checkRequirements(path.requirements)) {
                this.triggerAscension(path);
                return path;
            }
        }
        return null;
    }

    checkGhostPath() {
        for (const [pathId, path] of Object.entries(this.ghostPaths)) {
            if (this.checkRequirements(path.requirements)) {
                this.triggerGhostPath(path);
                return path;
            }
        }
        return null;
    }

    checkGodPosition() {
        for (const [godId, god] of Object.entries(this.godPositions)) {
            if (this.checkRequirements(god.requirements)) {
                this.triggerGodPosition(god);
                return god;
            }
        }
        return null;
    }

    checkRequirements(requirements) {
        return requirements.every(req => this.checkRequirement(req));
    }

    checkRequirement(req) {
        switch (req.type) {
            case 'hasCard':
                return game.cardManager.countCardsById(req.cardId) > 0;
            case 'hasCardType':
                const cards = game.cardManager.getCardsByType(req.type);
                const subtypeCards = req.subtype ? cards.filter(c => c.getAspectValue(req.subtype) > 0) : cards;
                return subtypeCards.length >= (req.count || 1);
            case 'hasResource':
                return game.resourceSystem.getResource(req.resource) >= req.amount;
            case 'hasFaith':
                return game.resourceSystem.getResource('faith') >= req.amount;
            case 'hasAspect':
                const totalAspect = game.cardManager.getCardsByAspect(req.aspect, req.value);
                return totalAspect.length > 0;
            case 'attributeLevel':
                const key = game.resourceSystem.getAttributeKey(req.attribute);
                const levelInfo = game.resourceSystem.getLevelInfo(key);
                return levelInfo && levelInfo.level >= req.level;
            case 'isDead':
                return game.resourceSystem.getResource('health') <= 0;
            case 'isSeason':
                return game.timer.getPhaseOfDay() === req.season;
            case 'hasContamination':
                return game.resourceSystem.getResource('contamination') >= req.amount;
            case 'hasDisciple':
                const disciples = game.cardManager.getCardsByType('character').filter(c => c.getAspectValue('disciple') > 0);
                return disciples.length >= req.count;
            case 'hasDefeatedOpponents':
                return game.battleSystem.battles.filter(b => b.outcome === 'victory').length >= req.count;
            case 'contaminationMax':
                return game.resourceSystem.getResource('contamination') >= 100;
            case 'attributeZero':
                const attrKey = game.resourceSystem.getAttributeKey(req.attribute);
                return game.resourceSystem.getExperience(attrKey) <= 0;
            case 'resourceZero':
                return game.resourceSystem.getResource(req.resource) <= 0;
            case 'lowActivity':
                return game.actionSystem.activeActions.length === 0;
            case 'hasPath':
                return this.currentPath === req.pathId;
            default:
                return false;
        }
    }

    triggerAscension(path) {
        this.currentPath = path.id;
        this.emit('ascensionTriggered', { path });

        path.effects.forEach(effect => {
            this.executeEffect(effect);
        });

        this.showAscensionNotification(path);
    }

    triggerGhostPath(path) {
        this.currentPath = path.id;
        this.emit('ghostPathTriggered', { path });

        path.effects.forEach(effect => {
            this.executeEffect(effect);
        });
    }

    triggerGodPosition(god) {
        this.emit('godPositionGranted', { god });

        god.effects.forEach(effect => {
            this.executeEffect(effect);
        });
    }

    executeEffect(effect) {
        switch (effect.type) {
            case 'addCard':
                game.cardManager.addCard({
                    id: effect.cardId,
                    name: this.getCardName(effect.cardId),
                    type: 'effect',
                    aspects: this.getCardAspects(effect.cardId),
                    duration: -1
                });
                break;
            case 'removeCard':
                const cards = game.cardManager.getCardsById(effect.cardId);
                cards.forEach(c => game.cardManager.removeCard(c.uniqueId));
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
            case 'transformToSpirit':
                const bodyCards = game.cardManager.getCardsByType('attribute').filter(c => c.getAspectValue('体魄') > 0);
                bodyCards.forEach(c => {
                    c.type = 'character';
                    c.addAspect('鬼', 1);
                });
                break;
            case 'transformLocationToCave':
                const landCards = game.cardManager.getCardsById('location_blessed_land');
                landCards.forEach(c => {
                    c.id = 'location_cave';
                    c.name = '洞天';
                    c.addAspect('太初', 3);
                    c.addAspect('太素', 3);
                });
                break;
            case 'becomeLaw':
                this.triggerEnding('ending_celestial_ascension');
                break;
            case 'triggerEnding':
                this.triggerEnding(effect.endingId);
                break;
            case 'triggerEvent':
                game.eventSystem.triggerEvent({ id: effect.eventId });
                break;
        }
    }

    getCardName(cardId) {
        const names = {
            'effect_ghost_immortal': '鬼仙之体',
            'effect_human_immortal': '人仙之体',
            'effect_earth_immortal': '地仙之体',
            'effect_heaven_immortal': '神仙之体',
            'effect_ghost_king': '鬼王之力',
            'effect_ghost_emperor': '鬼帝之威',
            'effect_land_god': '土地神权',
            'effect_city_god': '城隍神权',
            'effect_mountain_god': '山神神权'
        };
        return names[cardId] || cardId;
    }

    getCardAspects(cardId) {
        const aspects = {
            'effect_ghost_immortal': [{ name: '太阴', value: 5 }, { name: '鬼', value: 3 }],
            'effect_human_immortal': [{ name: '太阳', value: 5 }, { name: '人', value: 3 }],
            'effect_earth_immortal': [{ name: '太素', value: 5 }, { name: '洞天', value: 3 }],
            'effect_heaven_immortal': [{ name: '太初', value: 5 }, { name: '阳神', value: 3 }],
            'effect_ghost_king': [{ name: '太阴', value: 4 }, { name: '诡阴', value: 3 }],
            'effect_ghost_emperor': [{ name: '太阴', value: 6 }, { name: '诡阴', value: 5 }],
            'effect_land_god': [{ name: '太素', value: 3 }, { name: '信仰', value: 5 }],
            'effect_city_god': [{ name: '太素', value: 4 }, { name: '信仰', value: 8 }],
            'effect_mountain_god': [{ name: '太素', value: 5 }, { name: '信仰', value: 10 }]
        };
        return aspects[cardId] || [];
    }

    checkEndings() {
        for (const [endingId, ending] of Object.entries(this.endings)) {
            if (this.checkRequirements(ending.conditions)) {
                this.triggerEnding(endingId);
                return ending;
            }
        }
        return null;
    }

    triggerEnding(endingId) {
        const ending = this.endings[endingId];
        if (!ending) return;

        this.emit('endingTriggered', { ending });
        this.showEndingNotification(ending);

        game.timer.stop();
    }

    showAscensionNotification(path) {
        const notification = document.getElementById('event-notification');
        const title = document.getElementById('event-title');
        const content = document.getElementById('event-content');
        const choices = document.getElementById('event-choices');

        title.textContent = `${path.name}证道`;
        content.textContent = path.description;
        choices.innerHTML = '';

        const btn = document.createElement('button');
        btn.className = 'event-btn btn-primary';
        btn.textContent = '开始登仙仪式';
        btn.onclick = () => {
            notification.style.display = 'none';
            game.actionSystem.startAction('ritual', []);
        };
        choices.appendChild(btn);

        notification.style.display = 'block';
    }

    showEndingNotification(ending) {
        const notification = document.createElement('div');
        notification.className = 'floating-panel';
        notification.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 600px;
            max-width: 90vw;
            padding: 30px;
            background: rgba(0,0,0,0.9);
            border: 2px solid ${ending.type === 'victory' ? '#ffd700' : ending.type === 'defeat' ? '#ff6b6b' : '#00d4ff'};
            border-radius: 12px;
            z-index: 3000;
            text-align: center;
        `;

        const title = document.createElement('h2');
        title.textContent = ending.name;
        title.style.cssText = `
            font-size: 28px;
            margin-bottom: 20px;
            color: ${ending.type === 'victory' ? '#ffd700' : ending.type === 'defeat' ? '#ff6b6b' : '#00d4ff'};
            text-shadow: 0 0 20px rgba(255,255,255,0.3);
        `;

        const content = document.createElement('p');
        content.textContent = ending.description;
        content.style.cssText = `
            font-size: 16px;
            line-height: 1.8;
            color: #ddd;
            margin-bottom: 30px;
        `;

        const btn = document.createElement('button');
        btn.textContent = '重新开始';
        btn.className = 'event-btn btn-primary';
        btn.style.cssText = 'padding: 12px 32px; font-size: 16px;';
        btn.onclick = () => {
            location.reload();
        };

        notification.appendChild(title);
        notification.appendChild(content);
        notification.appendChild(btn);
        document.body.appendChild(notification);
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
}
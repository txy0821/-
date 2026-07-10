class ActionSystem {
    constructor() {
        this.actions = {};
        this.activeActions = [];
        this.listeners = [];
        this.initActions();
    }

    initActions() {
        this.registerAction('work', {
            id: 'work',
            name: '劳作',
            icon: '⛏️',
            description: '投入卡牌获取银钱',
            allowedTypes: ['attribute'],
            requiredAspects: {},
            duration: 2,
            execute: this.executeWork.bind(this)
        });

        this.registerAction('study', {
            id: 'study',
            name: '研读',
            icon: '📖',
            description: '投入典籍与慧心获取知识',
            allowedTypes: ['book', 'attribute'],
            requiredAspects: { '慧心': 1 },
            duration: 5,
            execute: this.executeStudy.bind(this)
        });

        this.registerAction('dream', {
            id: 'dream',
            name: '入梦',
            icon: '💤',
            description: '进入梦境探索潜意识',
            allowedTypes: ['attribute'],
            requiredAspects: { '道心': 1 },
            duration: 3,
            execute: this.executeDream.bind(this)
        });

        this.registerAction('explore', {
            id: 'explore',
            name: '探索',
            icon: '🗺️',
            description: '投入地点卡探索未知',
            allowedTypes: ['location', 'attribute'],
            requiredAspects: {},
            duration: 4,
            execute: this.executeExplore.bind(this)
        });

        this.registerAction('talk', {
            id: 'talk',
            name: '交谈',
            icon: '💬',
            description: '与角色交流获取情报',
            allowedTypes: ['character', 'attribute'],
            requiredAspects: {},
            duration: 1,
            execute: this.executeTalk.bind(this)
        });

        this.registerAction('ritual', {
            id: 'ritual',
            name: '仪式',
            icon: '⚗️',
            description: '举行神秘仪式',
            allowedTypes: ['book', 'material'],
            requiredAspects: { '香火愿力': 1 },
            duration: 10,
            execute: this.executeRitual.bind(this)
        });

        this.registerAction('craft', {
            id: 'craft',
            name: '炼制',
            icon: '🔥',
            description: '炼制丹药与法器',
            allowedTypes: ['material', 'book'],
            requiredAspects: {},
            duration: 5,
            execute: this.executeCraft.bind(this)
        });

        this.registerAction('practice', {
            id: 'practice',
            name: '修炼',
            icon: '🧘',
            description: '修炼提升属性',
            allowedTypes: ['attribute', 'book'],
            requiredAspects: { '清灵': 1 },
            duration: 3,
            execute: this.executePractice.bind(this)
        });
    }

    registerAction(id, config) {
        this.actions[id] = config;
    }

    getAction(id) {
        return this.actions[id];
    }

    getAllActions() {
        return Object.values(this.actions);
    }

    startAction(actionId, cardUniqueIds) {
        const action = this.actions[actionId];
        if (!action) {
            this.emit('actionFailed', { reason: '动作不存在', actionId });
            return;
        }

        const cards = cardUniqueIds.map(id => game.cardManager.getCard(id)).filter(Boolean);
        if (cards.length === 0) {
            this.emit('actionFailed', { reason: '未找到卡牌', actionId });
            return;
        }

        const aspectSystem = game.aspectSystem;
        if (action.requiredAspects) {
            const match = aspectSystem.checkAspectMatch(cards, action.requiredAspects);
            if (!match.success) {
                this.emit('actionFailed', { 
                    reason: `性相不足: 需要${match.missing.name} ${match.missing.needed}，当前${match.missing.has}`, 
                    actionId 
                });
                return;
            }
        }

        const activeAction = {
            id: `${actionId}_${Date.now()}`,
            actionId,
            cards,
            startTime: game.timer.elapsedTime,
            duration: action.duration,
            progress: 0
        };

        this.activeActions.push(activeAction);
        
        cards.forEach(card => {
            card.addStatus('in_action');
        });

        this.emit('actionStarted', { action: activeAction });
        return activeAction;
    }

    tick() {
        const completedActions = [];
        
        this.activeActions.forEach(action => {
            action.progress++;
            this.emit('actionProgress', { action });

            if (action.progress >= action.duration) {
                completedActions.push(action);
            }
        });

        completedActions.forEach(action => this.completeAction(action));
    }

    completeAction(action) {
        const actionConfig = this.actions[action.actionId];
        
        action.cards.forEach(card => {
            card.removeStatus('in_action');
        });

        try {
            const result = actionConfig.execute(action);
            this.emit('actionCompleted', { action, result });
        } catch (error) {
            this.emit('actionFailed', { action, reason: error.message });
        }

        this.activeActions = this.activeActions.filter(a => a.id !== action.id);
    }

    executeWork(action) {
        const cards = action.cards;
        let totalOutput = 0;
        
        cards.forEach(card => {
            const bodyValue = card.getAspectValue('体魄');
            const mindValue = card.getAspectValue('慧心');
            
            if (bodyValue > 0) {
                totalOutput += 2;
                if (Math.random() < 0.1) {
                    game.cardManager.addCard({
                        id: 'effect_soreness',
                        name: '肌肉酸痛',
                        type: 'effect',
                        aspects: [{ name: '体魄', value: -1 }],
                        duration: 3
                    });
                }
            }
            
            if (mindValue > 0) {
                totalOutput += 3;
                if (Math.random() < 0.15) {
                    game.cardManager.addCard({
                        id: 'effect_burnout',
                        name: '灵感枯竭',
                        type: 'effect',
                        aspects: [{ name: '慧心', value: -1 }],
                        duration: 3
                    });
                }
            }
        });

        for (let i = 0; i < totalOutput; i++) {
            game.cardManager.addCard({
                id: 'resource_money_copper',
                name: '银钱·铜板',
                type: 'resource',
                aspects: [{ name: '银钱', value: 1 }, { name: '凡俗', value: 1 }],
                duration: -1,
                stackLimit: 10
            });
        }

        return { output: totalOutput, type: 'money' };
    }

    executeStudy(action) {
        const books = action.cards.filter(c => c.type === 'book');
        const minds = action.cards.filter(c => c.type === 'attribute' && c.getAspectValue('慧心') > 0);
        
        let totalProgress = 0;
        let success = true;

        books.forEach(book => {
            const mindPower = minds.length > 0 ? minds.reduce((sum, m) => sum + m.getAspectValue('慧心'), 0) : 1;
            const progress = Math.min(100, book.readProgress + mindPower * 20);
            book.readProgress = progress;

            totalProgress += progress;

            if (book.readProgress >= (book.maxReadProgress || 100)) {
                this.onBookCompleted(book);
            }

            if (book.hasStatus('forbidden') && Math.random() < 0.3) {
                game.cardManager.addCard({
                    id: 'effect_madness',
                    name: '心魔',
                    type: 'effect',
                    aspects: [{ name: '疯狂', value: 1 }],
                    duration: 5
                });
                success = false;
            }
        });

        minds.forEach(mind => {
            game.resourceSystem.addExperience('慧心', 5);
        });

        return { progress: totalProgress, success };
    }

    onBookCompleted(book) {
        const rewards = {
            'book_sanzijing': () => game.resourceSystem.addExperience('慧心', 10),
            'book_lunyu': () => {
                game.resourceSystem.addExperience('慧心', 15);
                game.cardManager.addCard({
                    id: 'effect_talk_bonus',
                    name: '辩才无碍',
                    type: 'effect',
                    aspects: [{ name: '交谈', value: 1 }],
                    duration: -1
                });
            },
            'book_laozi': () => {
                game.resourceSystem.addExperience('慧心', 20);
                game.resourceSystem.addExperience('道心', 10);
            },
            'book_huangdi': () => {
                game.resourceSystem.addExperience('慧心', 15);
                game.cardManager.addCard({
                    id: 'effect_heal_bonus',
                    name: '医理精通',
                    type: 'effect',
                    aspects: [{ name: '治疗', value: 2 }],
                    duration: -1
                });
            }
        };

        const rewardFn = rewards[book.id];
        if (rewardFn) rewardFn();

        game.cardManager.removeCard(book.uniqueId);
    }

    executeDream(action) {
        const rewards = [
            { id: 'effect_inspiration', name: '灵光一闪', type: 'effect', aspects: [{ name: '研读', value: 2 }, { name: '灵感', value: 1 }], duration: 3 },
            { id: 'effect_dream_insight', name: '梦境启示', type: 'effect', aspects: [{ name: '入梦', value: 2 }], duration: 3 },
            { id: 'resource_qi_clear', name: '清灵·微光', type: 'resource', aspects: [{ name: '清灵', value: 1 }, { name: '太初', value: 1 }], duration: -1 }
        ];

        const reward = rewards[Math.floor(Math.random() * rewards.length)];
        game.cardManager.addCard(reward);

        if (Math.random() < 0.2) {
            game.cardManager.addCard({
                id: 'effect_trauma',
                name: '精神创伤',
                type: 'effect',
                aspects: [{ name: '道心', value: -1 }],
                duration: 5
            });
        }

        game.resourceSystem.addExperience('道心', 3);
        return { reward, type: 'dream' };
    }

    executeExplore(action) {
        const locations = action.cards.filter(c => c.type === 'location');
        let rewards = [];

        locations.forEach(location => {
            const depth = location.getAspectValue('depth') || 1;
            const rand = Math.random();

            if (depth >= 3 && rand < 0.3) {
                rewards.push({
                    id: 'resource_money_silver',
                    name: '银钱·碎银',
                    type: 'resource',
                    aspects: [{ name: '银钱', value: 3 }, { name: '凡俗', value: 2 }],
                    duration: -1
                });
            } else if (rand < 0.5) {
                rewards.push({
                    id: 'material_herb',
                    name: '草药',
                    type: 'material',
                    aspects: [{ name: '木', value: 2 }, { name: '生机', value: 2 }],
                    duration: -1
                });
            } else {
                rewards.push({
                    id: 'effect_exhaustion',
                    name: '旅途劳顿',
                    type: 'effect',
                    aspects: [{ name: '体魄', value: -1 }],
                    duration: 2
                });
            }
        });

        rewards.forEach(r => game.cardManager.addCard(r));
        return { rewards, type: 'explore' };
    }

    executeTalk(action) {
        const characters = action.cards.filter(c => c.type === 'character');
        let results = [];

        characters.forEach(char => {
            const trust = char.getAspectValue('trust') || 0;
            const success = Math.random() < (0.5 + trust * 0.1);

            if (success) {
                results.push({ type: 'info', message: `从${char.name}处获得情报` });
                game.cardManager.addCard({
                    id: 'effect_talk_success',
                    name: '人脉广通',
                    type: 'effect',
                    aspects: [{ name: '交谈', value: 1 }],
                    duration: 3
                });
            } else {
                results.push({ type: 'fail', message: `与${char.name}交谈失败` });
            }
        });

        return { results, type: 'talk' };
    }

    executeRitual(action) {
        const materials = action.cards.filter(c => c.type === 'material');
        const offerings = materials.length;

        if (offerings >= 3) {
            game.cardManager.addCard({
                id: 'effect_blessing',
                name: '天恩眷顾',
                type: 'effect',
                aspects: [{ name: '祝福', value: 3 }],
                duration: 10
            });
            game.resourceSystem.addResource('merit', 10);
            return { success: true, type: 'blessing' };
        } else {
            if (Math.random() < 0.3) {
                game.cardManager.addCard({
                    id: 'effect_corruption',
                    name: '诡劫降临',
                    type: 'effect',
                    aspects: [{ name: '污染', value: 2 }],
                    duration: 5
                });
            }
            return { success: false, type: 'failed' };
        }
    }

    executeCraft(action) {
        const materials = action.cards.filter(c => c.type === 'material');
        
        if (materials.length >= 2) {
            const recipes = [
                { id: 'resource_potion_heal', name: '补气丹', type: 'resource', aspects: [{ name: '生机', value: 2 }], duration: -1 },
                { id: 'resource_potion_qi', name: '聚气散', type: 'resource', aspects: [{ name: '清灵', value: 1 }], duration: -1 },
                { id: 'weapon_talisman', name: '金刚符', type: 'weapon', aspects: [{ name: '防御', value: 2 }, { name: '太阳', value: 2 }], duration: -1, durability: 1 }
            ];

            const product = recipes[Math.floor(Math.random() * recipes.length)];
            game.cardManager.addCard(product);

            if (Math.random() < 0.2) {
                game.cardManager.addCard({
                    id: 'material_residue',
                    name: '废渣',
                    type: 'material',
                    aspects: [{ name: '杂质', value: 1 }],
                    duration: -1
                });
            }

            return { success: true, product };
        }

        return { success: false, reason: '原料不足' };
    }

    executePractice(action) {
        const bodies = action.cards.filter(c => c.type === 'attribute' && c.getAspectValue('体魄') > 0);
        const minds = action.cards.filter(c => c.type === 'attribute' && c.getAspectValue('慧心') > 0);
        const daoHearts = action.cards.filter(c => c.type === 'attribute' && c.getAspectValue('道心') > 0);

        bodies.forEach(body => game.resourceSystem.addExperience('体魄', 8));
        minds.forEach(mind => game.resourceSystem.addExperience('慧心', 8));
        daoHearts.forEach(dao => game.resourceSystem.addExperience('道心', 8));

        return { trained: action.cards.length, type: 'practice' };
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
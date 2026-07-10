const game = {
    timer: null,
    cardManager: null,
    aspectSystem: null,
    dragDropSystem: null,
    actionSystem: null,
    resourceSystem: null,
    eventSystem: null,
    battleSystem: null,
    ascensionSystem: null,
    
    init() {
        this.timer = new GameTimer({ hourDuration: 10000, speedMultiplier: 1 });
        this.cardManager = new CardManager();
        this.aspectSystem = new AspectSystem();
        this.actionSystem = new ActionSystem();
        this.resourceSystem = new ResourceSystem();
        this.eventSystem = new EventSystem();
        this.battleSystem = new BattleSystem();
        this.ascensionSystem = new AscensionSystem();
        
        const cardTable = document.getElementById('card-table');
        const actionSlots = document.getElementById('action-slots');
        this.dragDropSystem = new DragDropSystem(cardTable, actionSlots);
        
        this.setupEventListeners();
        this.initStartingCards();
        this.render();
        
        this.timer.start();
        this.startGameLoop();
    },
    
    setupEventListeners() {
        this.timer.on('hourChanged', (data) => {
            this.updateTimeDisplay(data);
            this.eventSystem.tick(data.hourIndex);
            this.resourceSystem.tick(data.hourIndex);
            this.cardManager.tick();
            this.actionSystem.tick();
            this.checkAscension();
        });
        
        this.timer.on('dayChanged', (data) => {
            this.updateDayDisplay(data);
        });
        
        this.cardManager.on('cardAdded', () => this.render());
        this.cardManager.on('cardRemoved', () => this.render());
        this.cardManager.on('cardUpdated', () => this.render());
        
        this.dragDropSystem.onDrop((data) => {
            this.handleCardDrop(data);
        });
        
        this.actionSystem.on('actionStarted', (data) => {
            console.log('动作开始:', data.action);
        });
        
        this.actionSystem.on('actionCompleted', (data) => {
            console.log('动作完成:', data.action, data.result);
        });
        
        this.actionSystem.on('actionFailed', (data) => {
            console.log('动作失败:', data.reason);
        });
        
        this.resourceSystem.on('resourceChanged', (data) => {
            this.updateResourceDisplay();
        });
        
        this.resourceSystem.on('contaminationChanged', (data) => {
            this.updateContaminationDisplay(data.total);
        });
        
        this.eventSystem.on('eventTriggered', (data) => {
            console.log('事件触发:', data.event.name);
        });
        
        this.battleSystem.on('battleStarted', (data) => {
            console.log('战斗开始:', data.battle);
        });
        
        this.battleSystem.on('battleEnded', (data) => {
            console.log('战斗结束:', data.outcome);
        });
        
        this.ascensionSystem.on('ascensionTriggered', (data) => {
            console.log('登仙触发:', data.path.name);
        });
        
        this.ascensionSystem.on('endingTriggered', (data) => {
            console.log('结局触发:', data.ending.name);
        });
    },
    
    initStartingCards() {
        const starterCards = [
            {
                id: 'attribute_body',
                name: '体魄·凡胎',
                type: 'attribute',
                aspects: [{ name: '体魄', value: 1 }, { name: '人', value: 1 }],
                duration: -1,
                stackLimit: 1
            },
            {
                id: 'attribute_mind',
                name: '慧心·蒙昧',
                type: 'attribute',
                aspects: [{ name: '慧心', value: 1 }, { name: '人', value: 1 }],
                duration: -1,
                stackLimit: 1
            },
            {
                id: 'attribute_dao',
                name: '道心·混沌',
                type: 'attribute',
                aspects: [{ name: '道心', value: 1 }, { name: '人', value: 1 }],
                duration: -1,
                stackLimit: 1
            },
            {
                id: 'resource_money_copper',
                name: '银钱·铜板',
                type: 'resource',
                aspects: [{ name: '银钱', value: 1 }, { name: '凡俗', value: 1 }],
                duration: -1,
                stackLimit: 10
            },
            {
                id: 'resource_money_copper',
                name: '银钱·铜板',
                type: 'resource',
                aspects: [{ name: '银钱', value: 1 }, { name: '凡俗', value: 1 }],
                duration: -1,
                stackLimit: 10
            },
            {
                id: 'book_sanzijing',
                name: '三字经',
                type: 'book',
                aspects: [{ name: '可研读', value: 1 }, { name: '慧心', value: 1 }, { name: '启蒙', value: 1 }],
                duration: -1,
                stackLimit: 1,
                readProgress: 0,
                maxReadProgress: 100
            },
            {
                id: 'location_city',
                name: '太虚城·外城',
                type: 'location',
                aspects: [{ name: '深度', value: 1 }, { name: '凡俗', value: 2 }],
                duration: -1,
                stackLimit: 1
            },
            {
                id: 'weapon_peach_sword',
                name: '桃木剑',
                type: 'weapon',
                aspects: [{ name: '法器', value: 1 }, { name: '太阳', value: 2 }, { name: '驱邪', value: 2 }],
                duration: -1,
                stackLimit: 1,
                durability: 10
            }
        ];
        
        starterCards.forEach(cardData => {
            this.cardManager.addCard(cardData);
        });
    },
    
    handleCardDrop(data) {
        const { cardUniqueId, slotAction } = data;
        
        const card = this.cardManager.getCard(cardUniqueId);
        if (!card) return;
        
        const action = this.actionSystem.getAction(slotAction);
        if (!action) return;
        
        this.actionSystem.startAction(slotAction, [cardUniqueId]);
        
        card.addStatus('in_action');
        this.render();
    },
    
    render() {
        const cards = this.cardManager.getAllCards();
        this.dragDropSystem.renderCards(cards);
        
        const actions = this.actionSystem.getAllActions();
        this.dragDropSystem.renderActionSlots(actions);
        
        this.updateResourceDisplay();
    },
    
    updateTimeDisplay(data) {
        document.getElementById('current-hour').textContent = data.hour;
        document.getElementById('current-day').textContent = `第${data.day}日`;
    },
    
    updateDayDisplay(data) {
        document.getElementById('current-day').textContent = `第${data.day}日`;
    },
    
    updateResourceDisplay() {
        const money = this.resourceSystem.getTotalMoney();
        document.getElementById('money').textContent = money;
    },
    
    updateContaminationDisplay(amount) {
        document.getElementById('contamination').textContent = `${amount}%`;
    },
    
    checkAscension() {
        this.ascensionSystem.checkAscension();
        this.ascensionSystem.checkGhostPath();
        this.ascensionSystem.checkGodPosition();
        this.ascensionSystem.checkEndings();
    },
    
    startGameLoop() {
        setInterval(() => {
            if (!this.timer.isRunning) return;
            
            this.cardManager.cards.forEach(card => {
                if (!card.isPermanent() && card.duration > 0) {
                    card.duration--;
                    if (card.duration <= 0) {
                        this.cardManager.removeCard(card.uniqueId);
                    }
                }
            });
            
            this.render();
        }, 1000);
    },
    
    saveGame() {
        const saveData = {
            timer: {
                currentHourIndex: this.timer.currentHourIndex,
                currentDay: this.timer.currentDay,
                elapsedTime: this.timer.elapsedTime
            },
            cards: this.cardManager.toJSON(),
            resources: this.resourceSystem.toJSON(),
            timestamp: Date.now()
        };
        
        localStorage.setItem('guidao_save', JSON.stringify(saveData));
        console.log('游戏已保存');
    },
    
    loadGame() {
        const saveData = localStorage.getItem('guidao_save');
        if (!saveData) return false;
        
        try {
            const data = JSON.parse(saveData);
            
            this.timer.currentHourIndex = data.timer.currentHourIndex;
            this.timer.currentDay = data.timer.currentDay;
            this.timer.elapsedTime = data.timer.elapsedTime;
            
            this.cardManager.loadFromJSON(data.cards);
            this.resourceSystem.loadFromJSON(data.resources);
            
            this.render();
            this.updateTimeDisplay({
                hour: this.timer.currentHourName,
                day: this.timer.currentDay,
                hourIndex: this.timer.currentHourIndex
            });
            
            console.log('游戏已加载');
            return true;
        } catch (error) {
            console.error('加载游戏失败:', error);
            return false;
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    game.init();
    
    const saveBtn = document.createElement('button');
    saveBtn.textContent = '保存';
    saveBtn.style.cssText = 'padding: 5px 15px; margin-left: 10px; cursor: pointer;';
    saveBtn.onclick = () => game.saveGame();
    document.getElementById('header').appendChild(saveBtn);
    
    const loadBtn = document.createElement('button');
    loadBtn.textContent = '读取';
    loadBtn.style.cssText = 'padding: 5px 15px; margin-left: 5px; cursor: pointer;';
    loadBtn.onclick = () => game.loadGame();
    document.getElementById('header').appendChild(loadBtn);
});
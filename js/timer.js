class GameTimer {
    constructor(options = {}) {
        this.hoursInDay = 12;
        this.hourNames = ['卯时', '辰时', '巳时', '午时', '未时', '申时', '酉时', '戌时', '亥时', '子时', '丑时', '寅时'];
        this.hourDuration = options.hourDuration || 60000;
        this.speedMultiplier = options.speedMultiplier || 1;
        this.currentHourIndex = 0;
        this.currentDay = 1;
        this.elapsedTime = 0;
        this.isRunning = false;
        this.timerId = null;
        this.listeners = [];
    }

    get currentHourName() {
        return this.hourNames[this.currentHourIndex];
    }

    get currentHourNumber() {
        return this.currentHourIndex + 1;
    }

    get isNight() {
        return this.currentHourIndex >= 7 && this.currentHourIndex <= 10;
    }

    get isMidnight() {
        return this.currentHourIndex === 9;
    }

    get isNoon() {
        return this.currentHourIndex === 3;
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

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.timerId = setInterval(() => {
            this.tick();
        }, this.hourDuration / this.speedMultiplier);
        this.emit('timerStarted', { hour: this.currentHourName, day: this.currentDay });
    }

    stop() {
        this.isRunning = false;
        if (this.timerId) {
            clearInterval(this.timerId);
            this.timerId = null;
        }
        this.emit('timerStopped', { hour: this.currentHourName, day: this.currentDay });
    }

    tick() {
        this.elapsedTime += this.hourDuration;
        this.currentHourIndex++;

        if (this.currentHourIndex >= this.hoursInDay) {
            this.currentHourIndex = 0;
            this.currentDay++;
            this.emit('dayChanged', { day: this.currentDay });
        }

        this.emit('hourChanged', {
            hour: this.currentHourName,
            hourIndex: this.currentHourIndex,
            day: this.currentDay,
            isNight: this.isNight,
            isMidnight: this.isMidnight,
            isNoon: this.isNoon
        });
    }

    setSpeed(multiplier) {
        this.speedMultiplier = multiplier;
        if (this.isRunning) {
            this.stop();
            this.start();
        }
    }

    advanceHours(hours) {
        for (let i = 0; i < hours; i++) {
            this.tick();
        }
    }

    reset() {
        this.stop();
        this.currentHourIndex = 0;
        this.currentDay = 1;
        this.elapsedTime = 0;
        this.emit('timerReset', { hour: this.currentHourName, day: this.currentDay });
    }

    getTimeString() {
        return `第${this.currentDay}日 ${this.currentHourName}`;
    }

    getPhaseOfDay() {
        if (this.currentHourIndex >= 0 && this.currentHourIndex <= 2) return 'morning';
        if (this.currentHourIndex >= 3 && this.currentHourIndex <= 5) return 'afternoon';
        if (this.currentHourIndex >= 6 && this.currentHourIndex <= 7) return 'dusk';
        return 'night';
    }
}
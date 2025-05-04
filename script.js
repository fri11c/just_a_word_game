const SIZE = 750;// = Math.min(windowWidth, windowHeight);
const DESTROYING_TIME = 250;

const LONG_WORDS = [
    "incomprehensibilities", "indisciplinary", "biosignature", "inconsequential", "surreptitious", "hypothetically", "unmanageable", "collaborative", "implementation", "underdeveloped", "unavailingness", "misutilization", "lexicographist", "nontheoretical"
]

//Word types
const WORD_TYPES = {
    FALLING: 0,
    STANDING: 1,
    LONG: 2,
    VERY_LONG: 4,
    FLIP: 8,
};

let next_words = [];

const FALLING_SPEED = 0.05; //ms/s
const SHOW_TIME = 1000; //ms
const SECOUND_SHOW_TIME = 750; //ms
const DOWN_TIME = 500; //ms

class Word {
    constructor(type, words) {
        this.text = '';

        if(type & WORD_TYPES.VERY_LONG != 0) {
            this.text = LONG_WORDS[Math.floor(Math.random() * LONG_WORDS.length)].toLowerCase();
        }
        else {
            this.text = next_words[0];
            next_words.splice(0, 1);
        }

        this.cur_index = 0;
        
        this.type = type;
        this.textWidth = textWidth(str(this.text));
        print(this.text);
        
        this.x = Math.random() * (SIZE - this.textWidth);
        if(type % 2 == WORD_TYPES.FALLING) {
            this.y = 0;
        
            //check if the word is in another words
            for(let i = 0; i < words.length; i++) {
                let word = words[i];
                if(this.x + this.textWidth > word.x && this.x < word.x + this.textWidth) {
                    this.x = Math.random() * (SIZE - this.textWidth);
                    i = -1;
                }
            }
        }
        else if(type % 2 == WORD_TYPES.STANDING) {
            this.y = Math.random() * (SIZE / 3) + SIZE / 3;
        }
        
        this.destroyingTimer = -1;
        this.showingTimer = SHOW_TIME
    }
    
    update(deltaTime) {
        this.destroyingTimer -= deltaTime;
        this.showingTimer -= deltaTime;
        if(this.type % 2 == WORD_TYPES.FALLING) {
            this.y += FALLING_SPEED * deltaTime * ((this.destroyingTimer < 0)? 1 : (1 - this.destroyingTimer / DESTROYING_TIME) * 0.75);
        }
    }

    draw() {
        noStroke();
        fill(255);
        textAlign(LEFT, TOP)
        
        push();
        if(this.showingTimer > 0 && (this.type & WORD_TYPES.FLIP) != 0) {
            translate(this.x + this.textWidth / 2, this.y);
            scale(this.showingTimer / SHOW_TIME * -2 + 1, 1);
            translate(-this.x - this.textWidth / 2, -this.y);
        }
        text(this.text, this.x, this.y);
        pop();

        if(this.showingTimer < 0) {
            fill(200);
            rect(this.x - 1 + textWidth(this.text.substring(0, this.cur_index)), this.y - 1, textWidth(this.text.substring(this.cur_index)) + 2, textAscent() + textDescent() + 2);
        }

        if(this.destroyingTimer > 0) {
            fill(200, 200, 200, (this.destroyingTimer / DESTROYING_TIME) * 255);
            rect(this.x + textWidth(this.text.substring(0, this.cur_index - 1)), this.y - 1, textWidth(this.text.at(this.cur_index - 1)) + 2, 2 + (textAscent() + textDescent()));
        }
    }
}

let words = [];

class State {
    constructor(word_types, next_state) {
        this.word_types = word_types;
        this.next_state = next_state;
    }
}

const STATES = [
    new State([WORD_TYPES.FALLING], 1),
    new State([WORD_TYPES.FALLING, WORD_TYPES.FALLING | WORD_TYPES.FLIP], 1),
    new State([WORD_TYPES.FALLING, WORD_TYPES.FALLING], 3),
    new State([WORD_TYPES.LONG | WORD_TYPES.STANDING, WORD_TYPES.FALLING], 0),
];

function newState() {
    state = STATES[state].next_state;

    const xhr = new XMLHttpRequest();
    xhr.open("GET", `https://random-word-api.vercel.app/api?words=${ STATES[state].word_types.length }`, true);
    xhr.responseType = "json";
    xhr.send(null);
    xhr.onload = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            const data = xhr.response;
            console.log(data);
            next_words = data.map(word => word.toLowerCase());

            words = [];
            
            STATES.at(state).word_types.forEach(word_type => {
                words.push(new Word(word_type, words));
            });
        } else {
            console.log(`Error: ${xhr.status} ${xhr.readyState}`);
        }
        
    };
}

class Rocket {
    constructor() {
        this.SIZE = SIZE / 15;
        this.x = SIZE / 2 - this.SIZE / 2;
        this.y = SIZE - this.SIZE;
        this.letter = '';
        this.letterOld = '';

        this.destroyingTimer = -1;
        this.destroyLineX = [];
        this.destroyLineY = [];

        this.nextWordDestroy = [];
        this.lastWordIndex = [];

        this.downTimer = -1;
    }

    keydown() {
        if(this.downTimer < 0) {
            this.destroyLineX = [];
            this.destroyLineY = [];

            let destroySomething = false;
            for(let i = 0; i < words.length; i++) {
                let word = words[i];
                if(word.text.at(word.cur_index) == this.letter && word.showingTimer < 0) {
                    destroySomething = true;
                    word.cur_index++;
                    this.lastWordIndex.push(i);
                    if(word.cur_index >= word.text.length) {
                        this.nextWordDestroy.push(true);
                    }
                    this.letterOld = this.letter;

                    this.destroyingTimer = DESTROYING_TIME;
                    word.destroyingTimer = DESTROYING_TIME;
                    this.destroyLineX.push(word.x + textWidth(word.text.substring(0, word.cur_index - 1)) + textWidth(word.text[word.cur_index - 1]) / 2);
                    this.destroyLineY.push(word.y - 1 + (textAscent() + textDescent()));
                }
            }
            if(destroySomething) {
                this.letter = '';
            }
            else if(this.letter != '') {
                this.downTimer = DOWN_TIME;
            }
        }
    }

    update(deltaTime) {
        this.destroyingTimer -= deltaTime;
        this.downTimer -= deltaTime;

        if(this.destroyingTimer < 0) {

            for(let i = 0; i < this.nextWordDestroy.length; i++) {
                if(this.nextWordDestroy[i]) {
                    words.splice(this.lastWordIndex[i], 1);
                    
                    if(words.length == 0) {
                        newState();
                    }
                }
                this.letterOld = '';
            }
            
            this.nextWordDestroy = [];
            this.lastWordIndex = [];

        }
    }

    draw() {
        noStroke();
        fill(255);
        rect(this.x, this.y, this.SIZE, this.SIZE);

        if(this.downTimer > 0) {
            fill(255, 0, 0, (this.downTimer / DOWN_TIME) * 255);
            rect(this.x, this.y, this.SIZE, this.SIZE);
        }

        fill(0);
        textAlign(CENTER, CENTER);
        text(this.letterOld, this.x + this.SIZE / 2, this.y + this.SIZE / 2);

        if(this.destroyingTimer > 0) {
            for(let i = 0; i < this.destroyLineX.length; i++) {
                stroke((this.destroyingTimer / DESTROYING_TIME) * 255);
                strokeWeight(2);
                line(this.x + this.SIZE / 2, this.y - 1, this.destroyLineX[i], this.destroyLineY[i]);
            }
        }
    }
}


let rocket = new Rocket();
let state = 0;

let lastmillis = 0;

function preload() {

}

function setup() {
    createCanvas(SIZE,SIZE);

    angleMode(DEGREES);

    textFont('Arial', SIZE / 30);
    textAlign(CENTER, CENTER);

    document.addEventListener('keydown', (event) => {
        if(event.key.length === 1) {
            rocket.letter = event.key.toLowerCase();
            rocket.letterOld = event.key.toLowerCase();
            rocket.keydown();
        }
        if(event.key === 'Enter') {
            rocket.letter = '';
            rocket.letterOld = '';

            for(let i = 0; i < words.length; i++) {
                words[i].showingTimer = SECOUND_SHOW_TIME;
                rocket.destroyingTimer = -1;
                words[i].destroyingTimer = -1;
                words[i].cur_index = 0;
            }
            
        }
    });

    newState();
}

function draw() {
    background(20);

    deltaTime = millis() - lastmillis;
    lastmillis = millis();

    for(let i = 0; i < words.length; i++) {
        words[i].update(deltaTime);
    }
    rocket.update(deltaTime);	

    
    for(let i = 0; i < words.length; i++) {
        words[i].draw();
    }
    rocket.draw();
}
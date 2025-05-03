const SIZE = 750;// = Math.min(windowWidth, windowHeight);
const DESTROYING_TIME = 250;

//Word types
const WORD_TYPES = {
    FALLING: 0,
    STANDING: 1,
};

const FALLING_SPEED = 0.05; //ms/s
const SHOW_TIME = 1000; //ms
const SECOUND_SHOW_TIME = 750;

class Word {
    constructor(type) {
        this.text = '';

        const xhr = new XMLHttpRequest();
        xhr.open("GET", "https://random-word-api.vercel.app/api?words=1");
        xhr.send();
        xhr.responseType = "json";
        xhr.onload = () => {
        if (xhr.readyState == 4 && xhr.status == 200) {
            const data = xhr.response;
            console.log(data);
            this.text = data[0].toLowerCase();
        } else {
            this.text = 'error';
            console.log(`Error: ${xhr.status}`);
        }
        };
        this.cur_index = 0;

        this.type = type;
        this.x = Math.random() * (SIZE - textWidth(this.text));
        if(type === WORD_TYPES.FALLING) {
            this.y = 0;
        }
        else if(type === WORD_TYPES.STANDING) {
            this.y = Math.random() * (SIZE / 3) + SIZE / 3;
        }

        this.destroyingTimer = -1;
        this.showingTimer = SHOW_TIME
    }

    update(deltaTime) {
        this.destroyingTimer -= deltaTime;
        this.showingTimer -= deltaTime;
        if(this.type == WORD_TYPES.FALLING) {
            this.y += FALLING_SPEED * deltaTime * ((this.destroyingTimer < 0)? 1 : (1 - this.destroyingTimer / DESTROYING_TIME) * 0.75);
        }
    }

    draw() {
        noStroke();
        fill(255);
        textAlign(LEFT, TOP)
        text(this.text, this.x, this.y);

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

class Rocket {
    constructor() {
        this.SIZE = SIZE / 15;
        this.x = SIZE / 2 - this.SIZE / 2;
        this.y = SIZE - this.SIZE;
        this.letter = '';
        this.letterOld = '';

        this.destroyingTimer = -1;
        this.destroyLineX = 100;
        this.destroyLineY = 100;

        this.nextWordDestroy = false;
        this.lastWordIndex = null;
    }

    update(deltaTime) {
        this.destroyingTimer -= deltaTime;

        for(let i = 0; i < words.length; i++) {
            let word = words[i];
            if(word.text.at(word.cur_index) == this.letter && word.showingTimer < 0) {
                word.cur_index++;
                this.lastWordIndex = i;
                if(word.cur_index >= word.text.length) {
                    this.nextWordDestroy = true;
                }
                this.letterOld = this.letter;
                this.letter = '';

                this.destroyingTimer = DESTROYING_TIME;
                word.destroyingTimer = DESTROYING_TIME;
                this.destroyLineX = word.x + textWidth(word.text.substring(0, word.cur_index - 1)) + textWidth(word.text[word.cur_index - 1]) / 2;
                this.destroyLineY = word.y - 1 + (textAscent() + textDescent());
            }
        }

        if(this.destroyingTimer < 0) {
            if(this.lastWordIndex !== null) {
                this.letterOld = '';
            }
            if(this.nextWordDestroy) {
                words.splice(this.lastWordIndex, 1);
                this.nextWordDestroy = false;
                this.lastWordIndex = null;
            }
        }
    }

    draw() {
        noStroke();
        fill(255);
        rect(this.x, this.y, this.SIZE, this.SIZE);

        fill(0);
        textAlign(CENTER, CENTER);
        text(this.letterOld, this.x + this.SIZE / 2, this.y + this.SIZE / 2);

        if(this.destroyingTimer > 0) {
            stroke((this.destroyingTimer / DESTROYING_TIME) * 255);
            strokeWeight(2);
            line(this.x + this.SIZE / 2, this.y - 1, this.destroyLineX, this.destroyLineY);
        }
    }


}

let rocket = new Rocket();

let lastmillis = 0;

function setup() {
    createCanvas(SIZE,SIZE);

    textFont("Times new Roman", SIZE / 30);
    textAlign(CENTER, CENTER);

    document.addEventListener('keydown', (event) => {
        if(event.key.length === 1) {
            rocket.letter = event.key.toLowerCase();
            rocket.letterOld = event.key.toLowerCase();
        }
        if(event.key === 'Enter') {
            rocket.letter = ' ';
            rocket.letterOld = ' ';

            for(let i = 0; i < words.length; i++) {
                words[i].showingTimer = SECOUND_SHOW_TIME;
                rocket.destroyingTimer = -1;
                words[i].destroyingTimer = -1;
                words[i].cur_index = 0;
            }
        }
    });

    words.push(new Word(WORD_TYPES.FALLING));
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
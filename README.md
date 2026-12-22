# Rare Tower

A short climb. Each play draws ten general-knowledge prompts at random from a bank of more than a hundred, and the next climb leaves out the ten from the last one. Each prompt lasts twenty-five seconds. Type an answer and press Enter. A correct answer pauses the climb so you can review it before the next prompt. A miss says “Not an answer,” clears the box, and lets you try again. A common answer raises a pixel tower by one story. A rarer answer raises it further:

- Basic — 1 story
- Builder — 2 stories
- Professional — 3 stories
- World class — 4 stories

The score is the height of the tower. The ending review shows the finished building and the height, without a worker scene. The best climb stays in this browser. Start turns on a chiptune loop, and Music on/off toggles it.

A known ladder answer is scored immediately. Any other answer is checked against Wikipedia. If the article fits the prompt, the tier comes from how widely that article is known: language editions and recent page views. Obscure topics build more stories than household ones. If the lookup is down, the game says so and lets you try again.

## Run it

```bash
npm install
npm run dev
```

The dev server listens on [http://127.0.0.1:4631](http://127.0.0.1:4631).

```bash
npm test
npm run lint
npm run build
```

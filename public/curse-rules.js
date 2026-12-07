// Named effects; unknown expansion cards retain an explicit sample fallback.
// Data is paraphrased, not the printed card text. See reference/rules/base-progress.md.
export const CURSES={
 'Curse! Exploding Kneecaps':{effect:'explodingKneecaps',desc:'Потеря уровня; если надеты колючие коленки или наколенники развода, сбрось их и потеряй 2 уровня.'},
 'Curse! Tiny Hands':{effect:'persistent',key:'tinyHands',desc:'Нельзя носить шмотки, которым нужна больше чем одна рука. Чит и наёмник сохраняют свои исключения.'},
 'Lose a Level':{effect:'levels',amount:1,desc:'Потеряй 1 уровень.'},
 'Curse! Lose a Level':{effect:'levels',amount:1,desc:'Потеряй 1 уровень.'},
 'Curse! Duck of Doom':{effect:'levels',amount:2,desc:'Потеряй 2 уровня.'},
 'Curse! Lose a Big Item':{effect:'item',big:true,desc:'Сбрось одну большую шмотку из игры на свой выбор.'},
 'Curse! Lose a Small Item':{effect:'item',big:false,desc:'Сбрось одну небольшую шмотку из игры на свой выбор.'},
 'Curse! Lose the Armor You Are Wearing':{effect:'slot',slot:'body',desc:'Потеряй надетую броню.'},
 'Curse! Lose the Footgear You Are Wearing':{effect:'slot',slot:'feet',desc:'Потеряй надетую обувку.'},
 'Curse! Lose the Headgear You Are Wearing':{effect:'slot',slot:'head',desc:'Потеряй надетый головняк. Курица на голове тоже сбрасывается.'},
 'Curse! Lose Your Class':{effect:'identity',kind:'class',desc:'Сбрось все свои классы. Если классов нет — потеряй 1 уровень.'},
 'Curse! Lose Your Race':{effect:'identity',kind:'race',desc:'Сбрось все свои расы и стань человеком.'},
 'Curse! Change Class':{effect:'changeIdentity',kind:'class',desc:'Сбрось все классы и получи верхний класс из сброса дверей, который был там до этого проклятия. Без класса проклятие не действует.'},
 'Curse! Change Race':{effect:'changeIdentity',kind:'race',desc:'Сбрось все расы и получи верхнюю расу из прежнего сброса дверей. На человека не действует.'},
 'Curse! Change Sex':{effect:'persistent',key:'sex',desc:'Смени пол. В текущем или следующем бою получишь −5 к силе.'},
 'Curse! Chicken on Your Head':{effect:'persistent',key:'chicken',desc:'−1 ко всем своим броскам кубика. Потеря головняка от проклятия или непотребства убирает и курицу.'},
 'Curse! Malign Mirror':{effect:'persistent',key:'mirror',desc:'В текущем или следующем бою не работают бонусы шмоток, кроме брони. Снять кольцом можно только до участия в бою.'},
 'Truly Obnoxious Curse!':{effect:'strongest',desc:'Потеряй шмотку с наибольшим действующим боевым бонусом. При равенстве выбери сам.'},
 'Curse! Lose Two Cards':{effect:'neighbors',desc:'Сосед слева берёт случайную карту из твоей руки, затем сосед справа — ещё одну. Если карта одна, её получает сосед слева.'},
 'Curse! Income Tax':{effect:'tax',desc:'Сбрось шмотку. Остальные сбрасывают шмотки на сумму не меньше её цены. Кто не может заплатить — теряет все шмотки и 1 уровень.'}
};

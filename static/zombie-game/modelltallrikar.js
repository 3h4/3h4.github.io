// Modelltallrikarna: Team Plasmas rader vid serveringsbordet, rätt för rätt. Det här är det som gäller.
// Läses av fliken Skyltar (de utskrivna A4-arken), av 3D köket och 3D huset (figurerna och tallrikarna i stadierna C, E och F)
// och av instruktionsfilmerna i 3D huset. Ändra här, så följer allt med.
// steps: [lägg på, hur, redskap, vem]. end: vem som för ut den färdiga tallriken. diet: specialkostlapparna ({nyckel} = antal).
globalThis.MODELLTALLRIKAR = [
  { course: "Förrätt", time: "18.00", dish: "Gravad lax på kavring med sallad och hovmästarsås",
    plate: "Flat tallrik",
    steps: [
      ["Tallrik + kavring", "Ta en tallrik från travarna och lägg upp brödet", "Händerna (handske)", "Nils"],
      ["Bregott", "Bred på brödet", "Kniv", "Wiktor"],
      ["Sallad", "Lägg på brödet", "Handske", "Frida"],
      ["Gravad lax", "Lägg ovanpå salladen", "Handske", "Aurora"],
      ["Hovmästarsås", "Ovanpå laxen", "Sked", "Albin"],
    ],
    end: "Flytta ut färdig tallrik till buffertbordet",
    diet: [
      ["Vegetarisk", "Vegetarisk lax i stället för gravad lax", "veg-forratt"],
      ["Glutenfri", "Byt till vanlig lax · glutenfri kavring (eget fat, egen tång)", "glu-forratt"],
    ], std: "Byt ut till vanlig kavring och fortsätt med vanlig kost" },
  { course: "Varmrätt", time: "19.00–19.20", dish: "Eftermarinerad fläskytterfilé sous vide, potatisterrin, parmesan- och vitlökscrème, picklad rödlök, rårörda lingon, sallad med polkabeta",
    plate: "Flat tallrik · det varma läggs på sist",
    steps: [
      ["Tallrik", "Ta en tallrik från högen", "Händerna", "Nils"],
      ["Potatisterrin", "Varm · lyft ur formen, håll skivan på plats med handsken", "Tårtspade + handske", "Aurora"],
      ["Fläskytterfilé", "Varm · ta tallriken från Aurora (hon har båda händerna upptagna)", "Handske", "Albin"],
      ["Parmesancrème", "Kall", "Sked", "Frida"],
      ["Sallad + rödlök", "Sallad med polkabeta och picklad rödlök", "Handske", "Wiktor"],
      ["Lingonsylt", "", "Sked", "Nora"],
    ],
    end: "Emil tar tallriken till buffertbordet",
    diet: [
      ["Vegetarisk / Pescetarian", "Svampbiff i stället för fläsk (veg {veg-varmratt} + pesc {pesc-varmratt})", "vegpesc-varmratt"],
      ["Laktosfri (Niklas)", "Byt till fläsk · laktosfri crème fraiche i stället för parmesancrème", "lak-varmratt"],
    ], std: "Byt ut till parmesancrème och fortsätt med vanlig kost" },
  { course: "Efterrätt", time: "19.50–20.00", dish: "Äppelkaka med vaniljsås",
    plate: "Assiett",
    steps: [
      ["Assiett", "Ta från högen och ge till Wiktor", "Händerna", "Albin"],
      ["Äppelkaka", "", "Tårtspade", "Wiktor"],
      ["Vaniljsås", "", "Sked", "Aurora"],
    ],
    end: "Nils för ut de färdiga assietterna till buffertbordet",
    diet: [
      ["Glutenfri", "Glutenfri crunch i stället för äppelkaka", "glu-efterratt"],
    ], std: "Byt ut till vanlig äppelkaka och fortsätt med vanlig kost" },
];

// Bio de cada personaje (Elías, 28 dic 2026: «personajes de calidad que cantidad de personajes sin alma»). Los datos de
// siempre están en fichasPersonajes.ts, y los poderes y movimientos salen de su figura: aquí va lo que lo hace ser él.
export interface Bio {
  personalidad: string;
  /** Cómo se mueve y se para. */ cuerpo: string;
  /** Al festejar, al hacer algo suyo y al perder. Escritas: la única voz es la de Don ALVur. */ frases: readonly [string, string, string];
  /** Qué hace en los juegos lo que nadie más hace. */ ventaja: string;
  musica: string;
}

export const BIOS: Readonly<Record<string, Bio>> = {
  "doctor-strange-pelicula": {
    personalidad: "Elegante, seguro y un poco presumido.",
    cuerpo: "Casi no pisa el suelo: flota para caminar y vuela para correr.",
    frases: ["Ya vi cómo termina esto.", "Por aquí es más rápido.", "Eso no estaba en el libro."],
    ventaja: "Abre un portal y sale detrás de su rival.",
    musica: "Cítara y cuerdas misteriosas",
  },
  daisy: {
    personalidad: "Coqueta y presumida, hasta que se enoja.",
    cuerpo: "Camina y corre como pata. Cae despacio, aleteando.",
    frases: ["Con permiso, voy ganando.", "¡No me despeines!", "Hmm. Ni quería ganar."],
    ventaja: "Salta más alto que nadie y su graznido avienta a los de enfrente.",
    musica: "Swing de los años 40",
  },
  hulk: {
    personalidad: "Impaciente. Entre más lo molestan, peor para todos.",
    cuerpo: "Pisa tan pesado que el suelo tiembla cuando cae.",
    frases: ["¡Hulk gana!", "Piso débil.", "Hulk no triste. Hulk cansado."],
    ventaja: "Cada golpe que recibe hace más grande su aplauso.",
    musica: "Tambores y metales",
  },
  "iron-man": {
    personalidad: "Presumido, ingenioso y siempre con un plan B.",
    cuerpo: "Aterriza con una rodilla al piso, aunque nadie se lo pida.",
    frases: ["Soy Iron Man.", "Anoten esa caída.", "Fue falla del equipo."],
    ventaja: "Dispara con la mano y con el pecho, y cambia de armadura sin cambiar de personaje.",
    musica: "Guitarra eléctrica",
  },
  hulkbuster: {
    personalidad: "Tony, pero con diez veces más metal y menos paciencia.",
    cuerpo: "Pisa como grúa y truena los puños antes de pelear.",
    frases: ["Vete a dormir, grandote.", "Traje refacciones.", "Voy a necesitar otro brazo."],
    ventaja: "Es más alto que Hulk, y su repulsor alcanza de lejos.",
    musica: "Metal pesado con sirenas",
  },
  centinela: {
    personalidad: "Frío y terco: tiene una orden y no la suelta.",
    cuerpo: "Es el más alto de todos. Baja del cielo y camina sin prisa.",
    frases: ["Objetivo eliminado.", "Mutante detectado.", "Error. Reiniciando."],
    ventaja: "Su pisotón avienta a los que tenga cerca y sus ojos disparan de lejos.",
    musica: "Coro grave y máquinas",
  },
  bestia: {
    personalidad: "Culto y amable. Pide perdón antes de aventarte.",
    cuerpo: "Grandote y pesado, pero gira y salta como gimnasta.",
    frases: ["Elemental, mi amigo.", "Permítame mis lentes.", "Fascinante. Y doloroso."],
    ventaja: "Es de los más grandes y aun así da un supersalto.",
    musica: "Jazz con contrabajo",
  },
  "doctor-doom": {
    personalidad: "Orgulloso y calculador. Habla de sí mismo por su nombre.",
    cuerpo: "Camina derecho y sin prisa, como rey en su castillo.",
    frases: ["Doom ya lo sabía.", "Arrodíllense.", "Doom no perdió. Doom espera."],
    ventaja: "Ataca de lejos con hechizos y de cerca electrifica el piso.",
    musica: "Órgano y coro oscuro",
  },
  thor: {
    personalidad: "Ruidoso, noble y muy seguro de que va a ganar.",
    cuerpo: "Camina como si cargara el martillo y despega de un brinco.",
    frases: ["¡Por Asgard!", "¿Eso fue un trueno? Fui yo.", "Pido la revancha, mortal."],
    ventaja: "Llama rayos del cielo y su martillazo sacude a los que tenga cerca.",
    musica: "Rock con cuernos vikingos",
  },
  "capitan-america": {
    personalidad: "Correcto, terco y primero en la fila cuando hay problemas.",
    cuerpo: "Saluda como soldado y pelea cubierto por su escudo.",
    frases: ["Puedo hacer esto todo el día.", "¡Conmigo, equipo!", "Buen juego. Lo digo en serio."],
    ventaja: "Su escudo empuja a los que tenga cerca y puede correr a toda velocidad.",
    musica: "Marcha militar con trompetas",
  },
  ciclope: {
    personalidad: "Serio, planea todo y le molesta que no le hagan caso.",
    cuerpo: "Se planta firme, apunta con la cabeza y se acomoda el visor.",
    frases: ["Sigan el plan.", "No me quiten el visor.", "Había otro plan. Era mejor."],
    ventaja: "Pega de lejos: sus dos poderes son rayos.",
    musica: "Rock de los noventa",
  },
  magneto: {
    personalidad: "Elegante, rencoroso y convencido de que tiene razón.",
    cuerpo: "Prefiere flotar. Cruza los brazos y deja que el metal trabaje.",
    frases: ["¿Traes algo de metal?", "Todos caen a mis pies.", "Esto no se queda así."],
    ventaja: "Atrae a sus rivales y pelea desde el aire.",
    musica: "Orquesta grave con golpes de metal",
  },
  loki: {
    personalidad: "Encantador, tramposo y muy dramático.",
    cuerpo: "Hace reverencias de burla y desaparece con un giro de capa.",
    frases: ["Arrodíllense. Es más cómodo.", "¿Trampa? Qué palabra tan fea.", "Perdí a propósito."],
    ventaja: "Lanza hechizos de lejos y se escapa antes de que lo alcancen.",
    musica: "Violines traviesos",
  },
};

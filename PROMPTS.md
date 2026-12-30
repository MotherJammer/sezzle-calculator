# Prompts

The messages sent to the implementing agent, word for word and in order.
They were written by another Claude that coordinates the work, and approved by the human before being sent.
Where a message carried a file, the file is named in brackets instead of repeated.

## 1. Prepare the machine

````text
Prepara este Mac prestado (M1, 8 GB) para programar una calculadora full stack: API en Go y frontend en React con TypeScript. Es la prueba técnica de Sezzle. En este paso no escribas código de la app.

1. Revisa qué hay: si mi usuario es administrador, xcode-select -p, y las versiones de git, gh, go, node y npm. Revisa también el espacio libre en disco.

2. Instala solo lo que falte entre Go, Node LTS y gh, solo para mi usuario y sin sudo:
- Descarga los archivos oficiales para macOS arm64 desde go.dev, nodejs.org y las releases de cli/cli en GitHub.
- Verifica el checksum publicado de cada uno antes de extraerlo.
- Déjalos en ~/.local y agrega sus rutas a mi ~/.zshrc, sin borrar lo que ya tenga.
- No instales Homebrew ni Docker.
- Si falta git (Command Line Tools), no lo instales: dímelo, porque pide la clave de administrador.

3. Crea ~/Code/sezzle-calculator, vacío, con git init y la rama main. Si ya existe, no lo toques y avísame.

4. No inicies sesión en ninguna cuenta y no toques archivos fuera de mi carpeta de usuario. No hagas push ni crees repositorios en GitHub: eso lo hago yo.

5. Termina con un resumen corto: versión de cada herramienta comprobada en una terminal nueva, qué instalaste y dónde, cómo desinstalarlo todo, y qué quedó pendiente de mi parte.

Después te llegarán las reglas de trabajo (CLAUDE.md), el diseño (DESIGN.md) y el agente revisor. No empieces a programar antes de tenerlos.
````

## 2. Rules and design, part 1 of 5

````text
Parte 1 de 5: reglas de trabajo. No escribas nada todavía: responde solo "recibido". La parte 5 dice qué hacer.

===== CLAUDE.md, primera mitad =====
[file: CLAUDE.md, first half]
````

## 3. Rules and design, part 2 of 5

````text
Parte 2 de 5. Responde solo "recibido".

===== CLAUDE.md, segunda mitad =====
[file: CLAUDE.md, second half]

===== .claude/agents/reviewer.md =====
[file: .claude/agents/reviewer.md]
````

## 4. Rules and design, part 3 of 5

````text
Parte 3 de 5. No escribas nada todavía: responde solo "recibido".

===== DESIGN.md, primera mitad =====
[file: DESIGN.md, first half]
````

## 5. Rules and design, part 4 of 5

````text
Parte 4 de 5. No escribas nada todavía: responde solo "recibido".

===== DESIGN.md, segunda mitad (sigue la misma tabla, sin línea en blanco) =====
[file: DESIGN.md, second half]
````

## 6. Build the API, part 5 of 5

````text
Parte 5 de 5. Ahora sí, parte con la API en Go en ~/Code/sezzle-calculator.

===== .claude/settings.json =====
[file: .claude/settings.json]

PASOS
1. Crea CLAUDE.md, DESIGN.md, .claude/agents/reviewer.md y .claude/settings.json tal cual los recibiste. Crea PROMPTS.md con los mensajes que te he enviado en esta sesión, palabra por palabra; donde un mensaje traía un archivo, basta con nombrarlo. Aclara ahí que los redactó otro Claude que coordina el trabajo y que yo los aprobé.
2. Si git config user.name o user.email están vacíos en el repositorio, no hagas commits: sigue sin ellos y dilo en el resumen. No inventes una identidad.
3. Commit de esos archivos en main ("docs: agent rules and design").
4. En la rama feat/api, programa backend/ según DESIGN.md: aritmética separada de HTTP, el endpoint, validación, errores y tests de ambos. Commits chicos, con los checks de CLAUDE.md antes de cada uno.
5. Prueba el servidor local con curl: un caso por operación y los errores principales.
6. Ejecuta el agente reviewer sobre el diff y corrige lo confirmado. Anota en AI_WORKFLOW.md qué encontró y qué se hizo.
7. Detente ahí: no unas la rama a main, no hagas push y no empieces el frontend.

RESUMEN FINAL
Los checks con su salida, la cobertura, los hallazgos del revisor y lo que no verificaste. Explica además el código en pocas líneas, para que yo pueda defenderlo aunque Go sea nuevo para mí.
````

## 7. Git identity (sent while step 6 was in progress)

The email address is left out on purpose.

````text
Configura mi identidad de git solo en ~/Code/sezzle-calculator, sin --global:

git config user.name "Miguel Villalobos"
git config user.email "[email omitted]"

Con eso ya puedes hacer los commits del paso 3 en adelante. Si ya avanzaste sin commits, sepáralos en commits chicos: primero las reglas y el diseño en main, y después la API en feat/api. En PROMPTS.md no copies mi correo. Sigue con lo que estabas haciendo.
````

## 8. Build the interface

````text
Sigue con la interfaz: el teclado de calculadora en React, según DESIGN.md y CLAUDE.md.

1. En DESIGN.md marca como aprobados dos supuestos de la API: 0^0 es 1 y los números demasiado pequeños pasan a 0. Los demás siguen pendientes de mi aprobación.
2. Crea la rama feat/ui desde feat/api. No unas nada a main.
3. Crea frontend/ con Vite, React y TypeScript estricto. Puedes instalar con npm, solo dentro de frontend/: react, react-dom, vite, su plugin de React, typescript, vitest y su cobertura, jsdom, Testing Library, eslint con sus plugins de TypeScript y React, y los tipos que pidan. Cualquier otro paquete, pregúntamelo antes.
4. Commits chicos, con checks antes de cada uno: reductor puro con sus tests, cliente de la API con sus tests, y componentes y estilos con los suyos.
5. Debe verse como un producto terminado: diseño propio y limpio, sin copiar el de otra marca. Modo claro y oscuro, buen contraste, foco visible, botones cómodos en un teléfono de 320 px, y resultados y errores anunciados a lectores de pantalla. Textos en inglés.
6. En desarrollo, usa el proxy de Vite hacia localhost:8080, sin CORS en Go.
7. Prueba la app completa con el servidor real: 2 + 3 x 4 = 20, 200 + 10 % = 220, dividir por cero, raíz de un negativo, teclado físico, servidor apagado y reintento. Si tienes con qué, saca capturas en tamaño teléfono y escritorio y dime dónde quedaron, fuera del repositorio. Si no, dilo.
8. Pasa el agente reviewer sobre el diff de feat/ui, corrige lo confirmado y anótalo en AI_WORKFLOW.md. Agrega este mensaje a PROMPTS.md.
9. Detente ahí: sin push, sin unir a main, y sin Docker, CI ni README todavía.

Termina con un resumen corto: checks y cobertura, hallazgos, lo que no verificaste, los comandos para probarla y cómo funciona el código.
````

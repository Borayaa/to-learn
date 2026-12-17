---
title: The Android app
part: abu
when: Tuesday, 17:10
moment: On the bus home, Rina writes the lesson note in the app. The bus has no signal.
can:
  - read a few lines of Kotlin and say what a nullable type is
  - explain how Compose draws a screen from state
  - say why slow work must not run on the main thread, and what a coroutine does instead
  - design an outbox so that no note is lost and none is counted twice
---
## On the bus home

At 17:10 Rina sits on a bus. She opens the tutor app on her Android phone. She marks the lesson with Dimas as done and writes a short note: "Linear equations. Homework: page 41. Test on Friday." The bus enters an area without signal. She presses "Save", puts the phone away and closes her eyes.

Three things must go right. The app must not freeze while it waits for the network. The note must not be lost while there is no signal. And when the signal returns, the server must receive the note exactly once. The note also says "lesson done", and the pay of Rina follows that record.

This chapter explains the parts of an app that make this work. They are the Kotlin language, the screen toolkit Jetpack Compose, coroutines for waiting, and an offline-first design with an {{outbox}}.

## What an Android app is

An Android app is a package of compiled code, data and resources. The tools build an APK, which a phone installs, or an Android App Bundle, which Google Play turns into APKs for each device [@mobile-android-app-fundamentals]. Each app runs in its own Linux process with its own user id, so other apps cannot read its files [@mobile-android-app-fundamentals]. An app has four kinds of entry point. An {{activity}} is one screen; the others are services, broadcast receivers and content providers [@mobile-android-app-fundamentals]. The user must allow sensitive permissions, such as location and camera [@mobile-android-app-fundamentals].

Since August 2021, new apps on Google Play must use the App Bundle format [@mobile-play-publish]. A release build is signed, is not debuggable and has no debug logging [@mobile-play-publish].

## Kotlin in a few lines

{{Kotlin}} is the main language for Android. A program starts at `fun main()`. `val` makes a name that cannot change, `var` one that can. The compiler infers most types by itself [@mobile-kotlin-basic-syntax].

```kotlin
val price = 100_000          // cannot change
var meetingsLeft = 8         // can change
fun tutorFee(price: Int): Int = price * 65 / 100
```

One feature prevents a whole family of crashes. In Kotlin, a type cannot hold "nothing" ({{null}}) unless it says so with a question mark: `String` never holds null, `String?` may [@mobile-kotlin-null-safety]. The compiler refuses a direct call on a value that may be null [@mobile-kotlin-null-safety]. You have four tools. An `if` check tests the value. The safe call `?.` gives null instead of a crash. The Elvis operator `?:` gives a default. And `!!` crashes when the value is null [@mobile-kotlin-null-safety].

```kotlin
val note: String? = loadDraft()          // may be missing
val shown = note?.trim() ?: "No note yet"
```

Data from a server often has optional fields. Model them as nullable types and give defaults with `?:`. Avoid `!!` in the app.

## Compose: the screen is a function of state

Jetpack Compose builds the screen from functions marked `@Composable` [@mobile-android-basics-compose]. A composable function describes the screen for the current data. You do not change the parts of the screen by hand [@mobile-compose-mental-model]. When the data changes, Compose calls the function again. This is {{recomposition}}. Compose skips functions whose inputs did not change [@mobile-compose-mental-model].

This is the same idea as React in the chapter about the web: the screen follows the state. The rules are strict. Composables can run in any order, in parallel and very often. So each one must be fast and must give the same result for the same input. It must also have no side effects, such as a network call [@mobile-compose-mental-model]. Start side effects from callbacks, for example the press of a button.

```kotlin
@Composable
fun LessonDone(onSave: (String) -> Unit) {
    var note by rememberSaveable { mutableStateOf("") }
    Column {
        TextField(value = note, onValueChange = { note = it })
        Button(onClick = { onSave(note) }) { Text("Save") }
    }
}
```

`remember { mutableStateOf(x) }` keeps a value across recompositions, and a change to it schedules a new one. `remember` forgets the value when the phone turns; `rememberSaveable` keeps it [@mobile-compose-state]. With {{state hoisting}}, a composable gets its value and an event callback from its caller. State goes down and events go up; the guide calls this {{unidirectional data flow}} [@mobile-compose-state].

## The main thread and coroutines

The screen of a phone is drawn by one {{main thread}}. If that thread waits for the network, nothing else happens: no scroll, no press, no drawing. The app looks frozen.

The old answer was a second thread. But a thread is expensive. Each one usually needs a few megabytes of memory, and the Java runtime can handle only a few thousand at once [@mobile-kotlin-coroutines-basics]. Kotlin offers a lighter tool, the {{coroutine}}. A suspending function can pause without blocking its thread [@mobile-kotlin-coroutines-basics]. While it waits, the thread does other work. Coroutines are so light that one process can run millions of them [@mobile-kotlin-coroutines-basics].

Coroutines start only inside a scope. The scope waits for its children and cancels them when it ends; this is {{structured concurrency}} [@mobile-kotlin-coroutines-basics]. The builder `launch` starts work with no result; `async` starts work that returns a result later [@mobile-kotlin-coroutines-basics]. With `async`, three requests can wait at the same time.

:::widget threads

With a blocking wait and three requests of 1.2 s, the screen is frozen for 3.6 s. The scroll at 0.4 s answers only at the end. Switch to coroutines: the screen never freezes, and the list arrives after the slowest request, not after the sum.

A related tool is the {{Flow}}: a stream of many values over time. A cold flow is like a recipe; it runs only when somebody collects it [@mobile-kotlin-flow]. A hot flow such as `StateFlow` runs whether or not anybody listens, and all listeners share it [@mobile-kotlin-flow]. A screen can read a flow as state with `collectAsStateWithLifecycle()`, which stops when the screen is hidden [@mobile-compose-state].

## Layers: the screen, the data and one source of truth

The official guide splits an app into layers. The UI layer holds the screen and its state holders. The data layer holds repositories and data sources [@mobile-android-architecture]. Each type of data has a {{single source of truth}}, and data flows in one direction [@mobile-android-architecture]. The sample app "Now in Android" shows this shape. The screen reads from storage on the phone, and a background job brings new data from the server [@mobile-nowinandroid].

For storage on the phone, Room is a layer over SQLite. It checks the SQL when the app is built [@mobile-room]. For the network, the Ktor client sends requests as suspend calls [@mobile-ktor-client]. kotlinx.serialization turns JSON into Kotlin classes marked `@Serializable` [@mobile-kotlinx-serialization].

Here is one path from the server to the screen, in a few lines. The class describes one student as the server sends it. The repository asks the server inside a suspend function, saves the answer on the phone, and the screen reads only the local copy.

```kotlin
@Serializable
data class Student(val id: String, val name: String, val grade: Int, val note: String? = null)

class StudentRepository(private val api: HttpClient, private val db: StudentDao) {
    val students: Flow<List<Student>> = db.observeAll()      // the screen reads this

    suspend fun refresh() {
        val fresh: List<Student> = api.get("/api/students").body()
        db.replaceAll(fresh)                                    // the network only updates the phone
    }
}
```

Note three details. The field `note` may be missing, so it is nullable with a default. `refresh()` is a suspend function, so it can wait for the network without freezing the screen. And the screen never reads the network directly; it reads the flow from the database on the phone. If the network fails, the screen still shows the last good list. These details are small, but each one removes a common crash or a frozen screen.

## Offline first with an outbox

An {{offline-first}} app works without a network and catches up later. The guide describes the pattern. A repository has at least two sources: a local one and a network one. The local source is the source of truth for the app [@mobile-android-offline-first]. The screen reads from the local source; the network only updates it [@mobile-android-offline-first].

Writes go to the local source first, then into a queue. When the device is online again, the queue drains with {{exponential backoff}}: after each failed try, the app waits longer before the next one [@mobile-android-offline-first]. An Android library, WorkManager, runs this queue as persistent work [@mobile-android-offline-first]. This queue is the outbox. When two devices change the same thing, the app needs a rule. The common rule on phones is "last write wins" [@mobile-android-offline-first].

One more rule comes from the chapter on the server. A send can succeed on the server while the answer gets lost on the way back. The app does not know, so it sends again. If each note carries its own random id, the server can keep only one copy. This is the same idea as an idempotency key [@server-stripe-idempotency].

:::widget offline

Write three notes without signal. They wait in the outbox. Turn the signal on: the first answer gets lost, so the first note goes again after 10 seconds. With ids, the server keeps one copy. Turn ids off and repeat: the server now has a copy too many. Turn the outbox off: notes written without signal are lost.

### A worked example in rupiah

Rina teaches eight hours a month with this family. Each hour pays her Rp 65.000, so 8 × 65,000 = Rp 520.000. Her pay follows the "lesson done" records on the server.

- **A lost record.** Without an outbox, one note written on the bus is gone. The server sees seven lessons: 7 × 65,000 = Rp 455.000. Rina is short by Rp 65.000, which is 65,000 / 520,000 = 12.5 % of her month. Somebody must find and fix it by hand.
- **A double record.** With an outbox but without ids, one lost answer creates a copy. The server sees nine lessons: 9 × 65,000 = Rp 585.000. The marketplace pays Rp 65.000 too much, and Sari's package of eight shows only seven hours left.
- **Outbox and ids.** Eight notes, eight records, Rp 520.000. Both errors disappear.

## Push messages

A {{push message}} wakes the attention of a person; Firebase Cloud Messaging delivers them on Android. Sometimes the app is in the background. Then a notification message goes to the tray of the phone, and the code of the app does not run. A data message still reaches the code [@mobile-fcm-android]. The code then has only a few seconds; longer work must go to WorkManager [@mobile-fcm-android]. The service can also drop messages. This happens when more than 100 wait for one phone, or when the phone was offline for more than one month. Then the app must load everything again from the server [@mobile-fcm-android].

So a push says only "look here". The list of new students must always come from the server.

## Tests and how to learn

Manual testing scales poorly and misses old bugs that return [@mobile-android-testing-fundamentals]. Local tests run on the computer; instrumented tests run on a phone or an emulator [@mobile-android-testing-fundamentals]. Robolectric runs Android tests on the computer in seconds, without an emulator [@mobile-robolectric]. Roborazzi adds screenshot tests: a test fails when the new picture differs from the approved one [@mobile-roborazzi].

The free course "Android Basics with Compose" from Google has eight units and about 100 planned hours. It starts with a first Kotlin program [@mobile-android-basics-compose]. At five hours a week, that is about 20 weeks.

## The evidence and how strong it is

The facts of this chapter come from the official documentation of Kotlin and Android. They are primary sources for how the tools work, and they change with each version. Check the version of each example: the current Room page, for example, already documents a new major version [@mobile-room].

The advice on architecture and offline-first is expert guidance from Google, not the result of a study. It is reasonable, widely used and shown in a large sample app [@mobile-nowinandroid]. We found no study that measures how often notes are lost in apps without an outbox. The worked example therefore uses invented counts.

## Our conclusions

Inference: in a tutoring marketplace, the tutor app is a tool for work on the move. Signal on buses and in some homes is poor. Design every write of the app, such as "lesson done", attendance and notes, as local first with an outbox and an id.

Inference: the server stays the source of truth for money. The app may show a note at once, but pay follows only what the server stored once.

Inference: a push is a hint. Use it to start a sync, never as the record itself.

Inference: start with one screen and one write path, with tests, before many screens. The course and the documentation are free; the time is the real cost.

## Common mistakes

- **Waiting on the main thread.** The screen freezes. Use a suspending call in a coroutine.
- **Side effects inside a composable.** It may run many times. Start network calls from callbacks.
- **`!!` on data from the server.** One missing field crashes the app. Use `?.` and `?:`.
- **Sending without a local copy.** A write without signal is lost.
- **Retrying without an id.** A lost answer creates a copy on the server.
- **Trusting a push message.** Messages can be dropped; load the truth from the server.
- **`remember` for typed text.** The text is gone when the phone turns. Use `rememberSaveable`.

:::quiz
Q: What is the difference between `String` and `String?` in Kotlin?
A: `String` can never be null. `String?` may be null, and the compiler forces a check before a call.
Q: Why must a composable function have no side effects, such as a network call?
A: Compose can run it in any order, in parallel and very often. A side effect would then run many times.
Q: Three requests take 1.2 s each. How long is the screen frozen with a blocking wait, and when does the list appear with coroutines and async?
A: Frozen for 3.6 s with the blocking wait. With coroutines it never freezes, and the list appears after the slowest request: about 1.2 s if all three take 1.2 s.
Q: Rina writes a note without signal. What does an offline-first app do with it?
A: It saves the note on the phone first, puts it in an outbox, and sends the outbox with exponential backoff when the signal returns.
Q: Why does each note need its own id?
A: If an answer of the server gets lost, the app sends the note again. With the id, the server keeps only one copy, so a lesson is not counted twice.
Q: Rina earns Rp 65.000 an hour and teaches eight hours. One record is lost. How much is she short, as a share of her month?
A: Rp 65.000, which is 65,000 / 520,000 = 12.5 %.
:::

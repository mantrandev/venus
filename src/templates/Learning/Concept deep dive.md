---
_template:
  description: Learn a language, framework or idea in depth and explain it to yourself
---
## Topic

- What am I learning, and what do I want to be able to do with it?

## Sources

- 

## In My Own Words

- Explain it as if to a colleague who has never heard of it:

## Key Ideas

- **Idea**: what it means
  - Like:
  - Unlike:

## Questions

- Question
  - Answer, once I find it:

## Try It

```

```

- What I expected, and what happened:

## Where It Breaks

- When not to use it, and common mistakes:

## Check Myself

- [ ] I can explain it without looking at my notes
- [ ] I used it in something small

> # !Example
>
> ## Topic
>
> - Ownership in Rust. I want to stop fighting the compiler.
>
> ## In My Own Words
>
> - Every value has one owner. When the owner goes away, so does the value. You can lend a value to many readers or to one writer, never both at once.
>
> ## Key Ideas
>
> - **Move**: giving a value to someone else
>   - Like: handing over a house key
>   - Unlike: copying a reference in JavaScript, where both sides keep it
> - **Borrow**: lending it for a while
>   - Like: a library book
>   - Unlike: a pointer in C, which may outlive the thing it points to
>
> ## Questions
>
> - Why does `for x in list` use up the list?
>   - It moves the list into the loop. Write `for x in &list` to borrow it.
>
> ## Try It
>
> ```rust
> let name = String::from("Ada");
> let other = name;
> println!("{name}");
> ```
>
> - I expected two names. The compiler says `name` was moved.
>
> ## Where It Breaks
>
> - Graphs and parent links need more than one owner. Use `Rc`, or indexes into a list.

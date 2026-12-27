/** Survival lives. A miss costs one; every fifth correct answer in a row wins one back, never above the starting three.
 * `inARow` is the number of correct answers since the last miss, so it restarts whenever a life is lost. */
export const LIVES=3,WIN_BACK=5;
export function livesAfter(lives:number,correct:boolean,inARow:number):number{
 if(!correct)return Math.max(0,lives-1);
 return lives>0&&lives<LIVES&&inARow>0&&inARow%WIN_BACK===0?lives+1:lives
}
/** Correct answers so far towards the next life, or null when there is nothing to win back. */
export const winBackCount=(lives:number,inARow:number):number|null=>lives>0&&lives<LIVES?inARow%WIN_BACK:null;

execute @a[selected_item=diamond_sword] ~ ~ ~ effect @s speed 1 1 true
execute @a[selected_item=diamond_sword] ~ ~ ~ effect @s strength 1 1 true
execute @a[selected_item=diamond_sword] ~ ~ ~ execute @e[type=!player,type=!item,type=!xp_orb,r=2,c=1] ~ ~ ~ summon lightning_bolt ~ ~ ~

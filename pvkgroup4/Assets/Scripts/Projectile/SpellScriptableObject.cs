using System.Collections;
using System.Collections.Generic;
using UnityEngine;

// Left click on Project > create > "spells"
[CreateAssetMenu(fileName = "NewSpell", menuName = "Spells")]

// Derives from ScriptableObject
public class SpellScriptableObject : ScriptableObject {
    public float DamageAmount = 10f;
    public float LifeTime = 2f;
    public float Speed = 15f;
    public float SpellRadius = 0.5f;

}

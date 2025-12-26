using System.Collections;
using System.Collections.Generic;
using UnityEngine;

// Projectile videon - PlayerMagicSystem
public class Projectile : MonoBehaviour {
  [SerializeField] private Laser spellToCast;
  [SerializeField] private Transform castPoint;

  // Delay per casts every 0.25 seconds
  [SerializeField] private float timeBetweenCasts = 0.25f;

  private float currentCastTimer;


  private bool castingMagic = false;

    //InputSystem
  private PlayerControls playerControls;

  private void Awake() {
    playerControls = new PlayerControls();
  }

  // Enable controls for script
  private void OnEnable() {
    playerControls.Enable();
  }
  private void OnDisable() {
    playerControls.Disable();
  }
  // ^^^

  // Updates per second
  private void Update() {

    print(playerControls.Controls.Shoot.ReadValue<float>());
    // Left click value = 1 when left button is being pressed
    bool isSpellCastHeldDown = playerControls.Controls.Shoot.ReadValue<float>() > 0.1;

    // When castingMagic is false and isSpellCastHeldDown 
    if (!castingMagic && isSpellCastHeldDown) {
        castingMagic = true;

        // CastTimer is set to 0
        currentCastTimer = 0;
        CastSpell();
    }

    // Sets castingMagic to false when timeBetweenCasts is less than currentCastTimer
    if (castingMagic) {

          // counter that takes in realtime
            currentCastTimer += Time.deltaTime;

            // Stops the projectile from being cast inbetween
    if (currentCastTimer > timeBetweenCasts) castingMagic = false;
    }
    
  }

  void CastSpell() {
    Instantiate(spellToCast, castPoint.position, castPoint.rotation);
    //CastsSpell
  }
}

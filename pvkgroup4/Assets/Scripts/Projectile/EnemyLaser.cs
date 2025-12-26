using System.Collections;
using System.Collections.Generic;
using UnityEngine;

// Spell from original video

// Spherecollider - 
// RigidBody - Colission
[RequireComponent(typeof(SphereCollider))]
[RequireComponent(typeof(Rigidbody))]
public class EnemyLaser : MonoBehaviour{
    public SpellScriptableObject SpellToCast;
    public bool canStun;

    private SphereCollider myCollider;
    private Rigidbody myRigidbody;

    private void Awake() {
        myCollider = GetComponent<SphereCollider>();
        myCollider.isTrigger = true;

        // Sets the collider radius to the object spell radius
        myCollider.radius = SpellToCast.SpellRadius;

        myRigidbody = GetComponent<Rigidbody>();
        myRigidbody.isKinematic = true;

        //Removes itself if missed
        Destroy(this.gameObject, SpellToCast.LifeTime);
    }

    private void Update() {
        if (SpellToCast.Speed > 0) transform.Translate(UnityEngine.Vector3.forward * SpellToCast.Speed * Time.deltaTime);
    }

    private void OnTriggerEnter(Collider other)
    {
        Debug.Log("Trigger entered with: " + other.gameObject.name + ", canStun before check: " + canStun);
        // Apply spell effects to whatever we hit
        if (other.gameObject.CompareTag("Player"))
        {
            HealthComponent playerHealth = other.GetComponent<HealthComponent>();
            if (playerHealth != null)
            {
                playerHealth.TakeDamage(SpellToCast.DamageAmount);
            }
            // If the laser can stun, apply the stun effect
            if (canStun)
            {
                Debug.Log("Stunning the player.");
                TwinStickMovement playerMovement = other.GetComponent<TwinStickMovement>();
                playerMovement.GetStunned();
            }
            else
            {
                Debug.Log("Should stun but canStun is false.");
            }
            Destroy(gameObject);
        }
        // You might want to destroy the gameObject or invoke Spawner.EnemyDestroyed()
        // under other conditions as well, depending on your game logic.
    }

    public void SetCanStun(bool stunAbility)
    {
        this.canStun = stunAbility;
    }
}

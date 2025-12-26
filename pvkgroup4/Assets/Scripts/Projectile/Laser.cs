using System.Collections;
using System.Collections.Generic;
using UnityEngine;

// Spell from original video

// Spherecollider - 
// RigidBody - Colission
[RequireComponent(typeof(SphereCollider))]
[RequireComponent(typeof(Rigidbody))]
public class Laser : MonoBehaviour {

    public SpellScriptableObject SpellToCast;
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

    private void OnTriggerEnter(Collider other) {
        // apply spell effects to whatever we hit
        if (other.gameObject.CompareTag("Enemy")) {
            HealthComponent enemyhealth = other.GetComponent<HealthComponent>();
            enemyhealth.TakeDamage(SpellToCast.DamageAmount);
        }
        // apply hit particle effects
        // apply sound effects

        // Gets destroyed if it hits something
        Destroy(this.gameObject);

    }

}

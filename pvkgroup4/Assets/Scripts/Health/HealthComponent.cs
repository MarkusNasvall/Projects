using UnityEngine;
using UnityEngine.Events;
using System;

[Serializable] // This makes the event visible in the inspector
public class HealthChangeEvent : UnityEvent<float> { } // float could be the current health

public class HealthComponent : MonoBehaviour
{
    [SerializeField] private float maxHealth;
    private float currentHealth;
    public UnityEvent onDeath;

    // Define an event to notify when the health changes
    public HealthChangeEvent onHealthChanged;

    void Awake()
    {
        currentHealth = maxHealth;
        onHealthChanged.Invoke(currentHealth); // Invoke with the initial health percentage
    }

    public void TakeDamage(float damageToApply)
    {
        currentHealth -= damageToApply;
        currentHealth = Mathf.Max(currentHealth, 0); // Prevents health from going below 0
        onHealthChanged.Invoke(currentHealth / maxHealth); // Invoke on health change with the new health percentage

        if (currentHealth <= 0)
        {
            onDeath.Invoke(); // Invoke the death event
            Destroy(this.gameObject);
        }
    }
    public float GetCurrentHealthFraction()
    {
        return currentHealth / maxHealth;
    }

}





